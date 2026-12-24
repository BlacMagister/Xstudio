package id.xstudio.editor;

import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

final class Network {
    private static final String ROBLOX = "https://apis.roblox.com/assets/v1/";
    static final class UserError extends IOException {
        UserError(String text) { super(text); }
    }
    static String read(InputStream in, int max) throws IOException {
        ByteArrayOutputStream result = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int size;
        while ((size = in.read(buffer)) != -1) {
            if (result.size() + size > max) throw new IOException();
            result.write(buffer,0,size);
        }
        return result.toString("UTF-8");
    }

    static JSONObject send(String action, JSONObject body) throws Exception {
        if (action.matches("connect|sync|rotate|disconnect")) {
            String origin = body.getString("origin");
            if (!origin.matches("https://[A-Za-z0-9.-]+(:[0-9]{1,5})?"))
                throw new UserError("Gunakan alamat server HTTPS.");
            return request(origin + "/api/" + action,"POST",null,
                    "application/json",body.getJSONObject("payload").toString());
        }
        String key = body.getString("key");
        String id = body.getString("placeId");
        if (!key.matches("[!-~]{5,4096}") || !id.matches("[1-9][0-9]{0,15}"))
            throw new UserError("Periksa Place ID dan kunci Roblox.");
        if ("publish".equals(action)) {
            String xml = body.getString("xml");
            if (!id.equals(body.getString("confirm")) || !xml.startsWith("<roblox ") || !xml.endsWith("</roblox>"))
                throw new UserError("Data Place tidak valid.");
            String boundary = "Xstudio-" + UUID.randomUUID();
            String data = "--" + boundary + "\r\nContent-Disposition: form-data; name=\"request\"\r\n\r\n"
                    + "{\"assetId\":" + id + ",\"assetType\":\"Place\",\"published\":true}\r\n"
                    + "--" + boundary + "\r\nContent-Disposition: form-data; name=\"fileContent\"; filename=\"Xstudio.rbxlx\""
                    + "\r\nContent-Type: application/xml\r\n\r\n" + xml + "\r\n--" + boundary + "--\r\n";
            JSONObject result = request(ROBLOX+"assets/"+id,"PATCH",key,
                    "multipart/form-data; boundary="+boundary,data);
            String operation = result.optString("path");
            if (!operation.matches("operations/[A-Za-z0-9_-]{1,128}"))
                throw new UserError("ID operasi tidak tersedia. Cek Creator Dashboard.");
            return new JSONObject().put("operation",operation);
        }
        if (!"status".equals(action)) throw new UserError("Tindakan tidak tersedia.");
        String operation = body.getString("operation");
        if (!operation.matches("operations/[A-Za-z0-9_-]{1,128}")) throw new UserError("ID operasi tidak valid.");
        JSONObject result = request(ROBLOX+operation,"GET",key,null,null);
        if (result.has("error")) throw new UserError("Roblox menolak publikasi.");
        if (!result.optBoolean("done")) return new JSONObject().put("done",false);
        JSONObject asset = result.getJSONObject("response");
        if (!asset.optBoolean("isPublished") || !("assets/"+id).equals(asset.optString("path")))
            throw new UserError("Roblox belum mengonfirmasi Place.");
        return new JSONObject().put("done",true).put("revision",asset.optString("revisionId"));
    }

    private static JSONObject request(String url, String method, String key, String type, String body)
            throws Exception {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(url).openConnection();
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout("PATCH".equals(method) ? 90000 : 20000);
            connection.setRequestMethod(method);
            if (key != null) connection.setRequestProperty("x-api-key",key);
            if (body != null) {
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type",type);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                connection.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream out = connection.getOutputStream()) { out.write(bytes); }
            }
            int status = connection.getResponseCode();
            if (key == null && status == 410) throw new UserError("Sesi MCP berakhir.");
            if (status == 401 || status == 403) throw new UserError("Akses ditolak. Periksa izin.");
            if (status == 429) throw new UserError("Terlalu banyak permintaan. Coba lagi nanti.");
            if (status < 200 || status >= 300) throw new UserError("Permintaan ditolak ("+status+").");
            try (InputStream in = connection.getInputStream()) {
                return new JSONObject(read(in,1000000));
            }
        } finally { connection.disconnect(); }
    }
}
