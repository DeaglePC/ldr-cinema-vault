const fadeIn = Float32Array.from({length:129},(_,i)=>.5-.5*Math.cos(Math.PI*i/128))
const fadeOut = fadeIn.map(x=>1-x)

export function splicePlan(group,value) {
  const { id,a,b,anchorFrame,cutFrame,direction,fadeInFrames,fadeOutFrames,
    fps,minFrames,maxFrames,seconds }=group
  const frames=Math.max(minFrames,Math.min(maxFrames,Math.abs(value)))
  const pivot=anchorFrame+direction*frames
  // Both source recordings follow the picture at natural speed. Only their
  // gain curves move relative to the common film origin.
  return {
    pivot, from:Math.max(0,(Math.min(pivot,cutFrame)-29)/fps), end:seconds,
    audio:[a,b].map(name=>'media/demos/transition-lab/'+name),
    video:'media/demos/cut/'+id+'.mp4',
    schedule(gain,channel,when,from) {
      const at=when+pivot/fps-from
      gain.setValueAtTime(channel?0:1,when)
      if (channel) gain.setValueCurveAtTime(fadeIn,at,fadeInFrames/fps)
      else if (fadeOutFrames) {
        const length=fadeOutFrames/fps
        gain.setValueCurveAtTime(fadeOut,at-length,length)
      }
    },
  }
}
