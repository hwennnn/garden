import { createHash } from "node:crypto"
import { basename } from "node:path"
import { mkdirSync, writeFileSync } from "node:fs"

const revision = "ea104dacec62c0de699686887e3f920caeb4f3e3"
const files = {
  "tokenizer.json": "d241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66",
  "tokenizer_config.json": "9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3",
  "onnx/model_quantized.onnx": "6c9c6101a956d62dfb5e7190c538226c0c5bb9cb27b651234b6df063ee7dbfe4",
}
mkdirSync("model", { recursive: true })
for (const [file, digest] of Object.entries(files)) {
  const response = await fetch(
    `https://huggingface.co/Xenova/bge-small-en-v1.5/resolve/${revision}/${file}`,
    {
      signal: AbortSignal.timeout(90000),
    },
  )
  if (!response.ok) throw Error(`Model download failed (${response.status})`)
  const bytes = await response.bytes()
  if (createHash("sha256").update(bytes).digest("hex") !== digest)
    throw Error("Unexpected model digest")
  writeFileSync("model/" + basename(file), bytes)
}
