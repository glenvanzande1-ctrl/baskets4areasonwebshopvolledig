let engine;
async function getEngine() {
  if (!engine) engine = (async () => {
    const { AutoModel, AutoProcessor, RawImage, env } = await import("/product-photo-ai/transformers.web.min.js");
    env.allowLocalModels = false;
    env.useBrowserCache = true;
    env.backends.onnx.wasm.numThreads = 1;
    env.backends.onnx.wasm.wasmPaths = new URL("/product-photo-ai/", self.location.origin).href;
    const id = "onnx-community/BiRefNet_lite-ONNX";
    const revision = "de15b22ba131738a16dff04aab8bdf8dc32e3ac1";
    const progress_callback = (p) => {
      if (p.status === "progress") self.postMessage({ progress: Math.round(p.progress || 0) });
    };
    const [model, processor] = await Promise.all([
      AutoModel.from_pretrained(id, { device: "wasm", dtype: "fp32", revision, progress_callback }),
      AutoProcessor.from_pretrained(id, { revision, progress_callback }),
    ]);
    return { model, processor, RawImage };
  })().catch(error => { engine = undefined; throw error; });
  return engine;
}
self.onmessage = async ({ data }) => {
  try {
    const { model, processor, RawImage } = await getEngine();
    self.postMessage({ phase: "Foto analyseren…" });
    const bitmap = await createImageBitmap(data.file);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    try { ctx.drawImage(bitmap, 0, 0); } finally { bitmap.close(); }
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const input = new RawImage(pixels.data, canvas.width, canvas.height, 4).rgb();
    const { pixel_values } = await processor(input);
    const { output_image } = await model({ input_image: pixel_values });
    const mask = RawImage.fromTensor(output_image[0].sigmoid().mul(255).to("uint8"));
    const bytes = new Uint8Array(mask.data);
    self.postMessage({ mask: bytes, width: mask.width, height: mask.height }, [bytes.buffer]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) });
  }
};
