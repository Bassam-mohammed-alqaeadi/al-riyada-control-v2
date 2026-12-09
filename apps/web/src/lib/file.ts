// Reading a file the owner picked, as a data URL that can be stored and shown without a server.

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === "string") resolve(reader.result); else reject(new Error("تعذر قراءة الملف.")) }
    reader.onerror = () => reject(new Error("تعذر قراءة الملف."))
    reader.readAsDataURL(file)
  })
}
