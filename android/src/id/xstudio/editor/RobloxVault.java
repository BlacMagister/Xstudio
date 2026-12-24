package id.xstudio.editor;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

// Only the network bridge can read the credential. JavaScript can query presence or delete it.
final class RobloxVault {
    private static final String ALIAS="id.xstudio.editor.roblox.v1";
    private final SharedPreferences prefs;

    RobloxVault(Context context) {
        prefs=context.getSharedPreferences("roblox",Context.MODE_PRIVATE);
    }

    boolean exists(){ return prefs.contains("data") && prefs.contains("iv"); }

    private KeyStore store() throws Exception {
        KeyStore keys=KeyStore.getInstance("AndroidKeyStore");
        keys.load(null);
        return keys;
    }

    synchronized void save(String value) throws Exception {
        SecretKey key=(SecretKey)store().getKey(ALIAS,null);
        if(key==null) {
            KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).build());
            key=gen.generateKey();
        }
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,key);
        byte[] data=cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
        if(!prefs.edit().putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP))
            .putString("data",Base64.encodeToString(data,Base64.NO_WRAP)).commit())
            throw new java.io.IOException("Storage unavailable");
    }

    synchronized String read() throws Network.UserError {
        try {
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            byte[] iv=Base64.decode(prefs.getString("iv",""),Base64.NO_WRAP);
            cipher.init(Cipher.DECRYPT_MODE,store().getKey(ALIAS,null),new GCMParameterSpec(128,iv));
            return new String(cipher.doFinal(Base64.decode(prefs.getString("data",""),Base64.NO_WRAP)),StandardCharsets.UTF_8);
        }catch(Exception e){throw new Network.UserError("Masukkan ulang kunci Roblox.");}
    }

    synchronized void forget() throws Exception {
        store().deleteEntry(ALIAS);
        prefs.edit().clear().commit();
    }
}
