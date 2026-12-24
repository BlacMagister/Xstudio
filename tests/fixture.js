import { server } from '../server.js'
server(async (url, opts) => {
  if (opts.headers['x-api-key'] !== 'fake-key') return new Response(null, { status: 403 })
  if (opts.method === 'PATCH') return Response.json({ path: 'operations/test' })
  return Response.json({
    done: true,
    response: { path: 'assets/123', isPublished: true, revisionId: '42' },
  })
}).listen(3100, '127.0.0.1')
