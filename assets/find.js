// Search the catalogue, not the numerical parameters buried inside an English prompt.
const digitStarts = [0x660,0x6f0,0x966,0x9e6,0xe50]
export function folded(value) {
  return String(value).normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'')
    .replace(/[٠-٩۰-۹०-९০-৯๐-๙]/g,ch=>{
      const n=ch.charCodeAt(0)
      return n-digitStarts.find(start=>n>=start && n<start+10)
    })
    .toLowerCase()
    .replace(/[\s\p{Dash_Punctuation}·・_／/]/gu,'')
    .replace(/粘土/g,'黏土')
    .replace(/([jl])(?:型|形|剪辑|剪輯)(?:剪辑|剪輯|剪)?/g,'$1cut')
}
export function query(text) {
  const term=folded(text)
  const n=term.match(/^(?:#|第|no\.?|№)?(\d{1,3})(?:号|號|种|種|条|條|部|番)?(?:画风|畫風|样片|樣片|作品)?$/)
  return n ? { number:Number(n[1]) } : { term }
}
const terms = {
  'cut-01':'J cut J型剪辑 声音先入 聲音先入',
  'cut-02':'L cut L型剪辑 声音拖尾 聲音拖尾',
  'cut-03':'graphic match match cut 图形匹配',
  'cut-04':'match action match cut 动作匹配',
  'cut-06':'deadpan pause 留白 静音',
  'camera-01':'dolly push in 推镜 推进',
  'camera-02':'zoom in 光学变焦',
  'camera-03':'lateral truck 横移',
  'camera-04':'pan 摇镜',
  'camera-05':'crane boom 升降',
  'camera-06':'arc orbit 弧轨',
  'camera-07':'dolly zoom vertigo 滑动变焦',
  'camera-08':'rack focus pull focus 移焦',
  'camera-09':'一位观众 一位觀眾 An Audience of One motivated light 动机光 灯光 配音 拟音 混音 海岸 配音棚 混音棚 拟音室 声音 同期声 dialogue foley mix voice dubbing 声画切换',
  'camera-10':'rim light backlight 逆光 灯光',
  'shot-01':'scan scan a milk tea',
  'shot-02':'hologram holographic clerk',
  'shot-03':'through the wall',
  'shot-04':'last order',
  'shot-05':'street wakes up',
  'shot-06':'robot reaction',
}
const typeTerms={
  camera:'camera lighting 摄影 运镜 灯光 布光',
  cut:'editing transition 剪辑 转场',
  style:'visual style 画风',
  atelier:'drawing painting 绘制过程 海岸 海邊 coast seaside',
  shot:'Five Stars 五星好评 案例节选',
}
export const keywords = film => folded([terms[film.key],typeTerms[film.type],film.key,film.title,film.en,film.cn,
  film.studio,film.ref,film.dna,film.story,film.note,film.route,film.source,film.tags?.join(' '),film.promptEn,film.lesson].join('|'))
export const matchesFilm = (film,q) => q.number !== undefined
  ? Number(film.number) === q.number : !q.term || film.search.includes(q.term)
export const matchesRoom = (name,device,q) => q.term && folded(name+'|'+device).includes(q.term)
