// Classic worker because this MediaPipe release uses importScripts for its WASM glue.
// This file and its dependencies are fetched only after the camera opt-in.
let model
self.onmessage = async ({data}) => {
  if (data.init) {
    try {
      const {FilesetResolver, GestureRecognizer} = await import('./vision.js')
      const root = new URL('.', self.location.href).href
      const files = await FilesetResolver.forVisionTasks(root.slice(0,-1))
      model = await GestureRecognizer.createFromOptions(files, {
        baseOptions: {modelAssetPath: root + 'gesture_recognizer.task', delegate:'CPU'},
        runningMode: 'VIDEO', numHands: 1,
        cannedGesturesClassifierOptions: {scoreThreshold: .52}
      })
      postMessage({ready:true})
    } catch (e) { postMessage({error:'Local gesture model', detail:String(e)}) }
    return
  }
  const {frame, time} = data
  try {
    const result = model.recognizeForVideo(frame, time)
    const points = result.landmarks[0]
    const name = result.gestures[0]?.[0]?.categoryName || 'None'
    // Mirror around the camera centre to match the preview.
    const x = points ? 1 - (points[0].x + points[5].x + points[9].x + points[13].x + points[17].x)/5 : null
    postMessage({name,x,time})
  } catch (e) { postMessage({error:'Gesture inference',detail:String(e)}) }
  finally { frame.close() }
}
