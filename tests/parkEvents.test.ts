import { describe, expect, it } from 'vitest'
import { parkEvents } from '../app/utils/parkEvents'

describe('Published park events',()=>{
  it('keeps separate admission nights distinct from festivals',()=>{
    expect(parkEvents('ep','2027-04-01')).toHaveLength(2)
    expect(parkEvents('ep','2027-04-02')).toHaveLength(1)
    expect(parkEvents('hs','2027-03-24')[0]?.title).toContain('separate ticket')
    expect(parkEvents('mk','2027-03-24')).toEqual([])
  })
  it('uses inclusive dates and avoids extrapolating',()=>{
    expect(parkEvents('usf','2027-03-27')).toHaveLength(1)
    expect(parkEvents('usf','2027-03-28')).toEqual([])
    expect(parkEvents('ep','2028-04-01')).toEqual([])
  })
})
