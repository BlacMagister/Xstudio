// The native interface is present only inside the signed, bundled Android app.
export const android = Boolean(window.XstudioAndroid)
const tasks = new Map()
let serial = 0
window.xstudioReply = (id, value, error) => {
  const task = tasks.get(id)
  if (!task) return
  tasks.delete(id)
  if (error) return task.reject(new Error(error))
  try {
    task.resolve(JSON.parse(value))
  } catch {
    task.reject(new Error('Jawaban aplikasi tidak valid.'))
  }
}
export function native(action, data) {
  return new Promise((resolve, reject) => {
    const id = ++serial
    tasks.set(id, { resolve, reject })
    try {
      window.XstudioAndroid.request(id, action, JSON.stringify(data))
    } catch (e) {
      tasks.delete(id)
      reject(e)
    }
  })
}
if (android)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]')
    if (!a) return
    e.preventDefault()
    window.XstudioAndroid.browse(a.href)
  })
