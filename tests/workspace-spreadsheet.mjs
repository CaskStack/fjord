import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {gridCSV,gridWorkbook} from '@caskstack/fjord-workspace'

const columns=[{key:'channel',label:'Channel'},{key:'cases',label:'Cases'},{key:'active',label:'Enabled'}]
const rows=[{id:1,channel:'=1+1',cases:-12,active:false},{id:2,channel:'Wine & "Club"\n<sale>',cases:4.25,active:true}]

test('CSV quotes multiline values, neutralizes formulas and preserves negative numbers',()=>{
  assert.equal(gridCSV(rows,columns),'"Channel","Cases","Enabled"\r\n"\'=1+1",-12,"false"\r\n"Wine & ""Club""\n<sale>",4.25,"true"\r\n')
})

test('XLSX is a valid ZIP with safe text, typed numbers and booleans',async()=>{
  const file=gridWorkbook(rows,columns)
  assert.match(file.type,/spreadsheetml.sheet/)
  // Use a separate ZIP and XML implementation for the round-trip.
  execFileSync('python3',['-c',`
from io import BytesIO
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import sys
with ZipFile(BytesIO(sys.stdin.buffer.read())) as z:
    assert z.testzip() is None
    for path in z.namelist():
        ET.fromstring(z.read(path))
    sheet=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    assert not sheet.findall('.//{*}f')
    cells=sheet.findall('.//{*}c')
    assert [c.get('t') for c in cells[3:6]]==['inlineStr',None,'b']
    assert [''.join(c.itertext()) for c in cells[3:]]==['=1+1','-12','0','Wine & "Club"\\n<sale>','4.25','1']
`],{input:Buffer.from(await file.arrayBuffer())})
  assert.throws(()=>gridWorkbook([{id:2,channel:'x'.repeat(32768)}],columns),RangeError)
})
