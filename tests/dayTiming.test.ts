import { it, expect } from 'vitest'
import { earlier,shortHotel } from '../app/utils/dayTiming'
it('computes a morning plan without inventing unknown opening times',()=>{
 expect(earlier(earlier('08:30',45),40)).toBe('07:05')
 expect(earlier('',45)).toBe('')
 expect(shortHotel("Disney's Caribbean Beach Resort")).toBe('Caribbean Beach')
})
