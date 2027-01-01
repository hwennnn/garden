import { Tokenizer } from "@huggingface/tokenizers"
import { readFileSync } from "node:fs"
import { InferenceSession, Tensor } from "onnxruntime-node"

export type Embed = (text: string, query?: boolean) => Promise<Float32Array>

export async function loadModel(): Promise<Embed> {
  const tokenizer = new Tokenizer(
    JSON.parse(readFileSync("model/tokenizer.json", "utf8")),
    JSON.parse(readFileSync("model/tokenizer_config.json", "utf8")),
  )
  const model = await InferenceSession.create("model/model_quantized.onnx", {
    executionProviders: ["cpu"],
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
  })
  return async (text, query) => {
    const { ids } = tokenizer.encode(
      query ? "Represent this sentence for searching relevant passages: " + text : text,
    )
    if (ids.length > 256) ids.splice(255, ids.length - 256)
    const tensor = (values: number[]) =>
      new Tensor("int64", BigInt64Array.from(values, BigInt), [1, ids.length])
    const { last_hidden_state } = await model.run({
      input_ids: tensor(ids),
      attention_mask: tensor(ids.map(() => 1)),
      token_type_ids: tensor(ids.map(() => 0)),
    })
    const data = last_hidden_state.data
    if (!(data instanceof Float32Array) || data.length !== ids.length * 384)
      throw Error("Invalid embedding")
    const pooled = data.subarray(0, 384) // BGE uses the first token (CLS).
    const norm = Math.hypot(...pooled)
    if (!norm || !Number.isFinite(norm)) throw Error("Invalid vector")
    return pooled.map((value) => value / norm)
  }
}
