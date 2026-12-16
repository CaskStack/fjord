import type { GridRow, GridColumn } from './grid.js'

type Cell = GridRow[string]
function text(value: Cell) {
  return String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')
}
function quote(value: Cell) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  const raw = text(value)
  const safe = /^[\s\u0000-\u001f]*[=+@＝＋＠－-]|^[\t\r\n]/u.test(raw) ? "'" + raw : raw
  return '"' + safe.replaceAll('"','""') + '"'
}

function* records(rows: readonly GridRow[], columns: readonly GridColumn[]) {
  yield columns.map(c => c.label)
  for (const row of rows) yield columns.map(c => row[c.key])
}

export function gridCSV(rows: readonly GridRow[], columns: readonly GridColumn[]) {
  return Array.from(records(rows,columns), record => record.map(quote).join(',')).join('\r\n') + '\r\n'
}

// A stored ZIP suffices for the five XML parts in this single-sheet workbook.
// Entries contain fixed paths only. Cells never generate formulas or hyperlinks.
const crcTable = Uint32Array.from({length:256}, (_,i)=>{
  for(let bit=0;bit<8;bit++) i = i & 1 ? (i >>> 1) ^ 0xedb88320 : i >>> 1
  return i
})
function zip(parts: Record<string,string>) {
  const bytes = new TextEncoder()
  const chunks: BlobPart[] = []
  const directory: BlobPart[] = []
  let offset=0, size=0
  for (const [name,xml] of Object.entries(parts)) {
    const path=bytes.encode(name), body=bytes.encode(xml)
    const crc=body.reduce((c,n)=>crcTable[(c^n)&255]^(c>>>8),0xffffffff)^0xffffffff
    for (const central of [false,true]) {
      const block=new ArrayBuffer(central?46:30)
      const view=new DataView(block)
      const start=central?6:4
      view.setUint32(0,central?0x02014b50:0x04034b50,true)
      view.setUint16(4,20,true)
      view.setUint16(start,20,true)
      view.setUint16(start+8,33,true)
      view.setUint32(start+10,crc,true)
      view.setUint32(start+14,body.length,true)
      view.setUint32(start+18,body.length,true)
      view.setUint16(start+22,path.length,true)
      if (central) {
        view.setUint32(42,offset,true)
        directory.push(block,path)
        size+=46+path.length
      } else chunks.push(block,path,body)
    }
    offset+=30+path.length+body.length
  }
  const end=new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,directory.length/2,true)
  end.setUint16(10,directory.length/2,true)
  end.setUint32(12,size,true)
  end.setUint32(16,offset,true)
  return new Blob([...chunks,...directory,end.buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}

export function gridWorkbook(rows: readonly GridRow[], columns: readonly GridColumn[]) {
  if (rows.length >= 1048576 || columns.length > 16384) throw new RangeError('Selection exceeds Excel sheet limits.')
  const ns='http://schemas.openxmlformats.org/'
  const rel=ns+'officeDocument/2006/relationships'
  const sheet=ns+'spreadsheetml/2006/main'
  const link=(type:string,target:string)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`
  const data=Array.from(records(rows,columns),record=>'<row>'+record.map(v=>{
    if (typeof v==='number' && Number.isFinite(v)) return '<c><v>'+v+'</v></c>'
    if (typeof v==='boolean') return '<c t="b"><v>'+Number(v)+'</v></c>'
    const value=text(v)
    if(value.length>32767) throw new RangeError('A cell exceeds the Excel text limit.')
    const escaped=value.replace(/_x[0-9a-f]{4}_/gi,match=>'_x005F_'+match.slice(1))
      .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\r','&#13;')
    return '<c t="inlineStr"><is><t xml:space="preserve">'+escaped+'</t></is></c>'
  }).join('')+'</row>').join('')
  return zip({
    '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels':link('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${sheet}"><sheetData>${data}</sheetData></worksheet>`
  })
}
