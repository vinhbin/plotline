export const keplerNarration='Kepler observed four dips in brightness roughly fifty nine hours apart. The lowest reading, at hour 112.8, was 98.59 percent of the median.'
export const title='Finding exoplanets'
export const clips=[
  {title:'The transit dip', at:3.7, file:'transit', pause:10,
    lecture:'Notice what happens here as a planet crosses in front of its star.',
    text:'Brightness falls from one hundred percent to ninety eight percent at hour six, then recovers.',
    csv:'Hours,Brightness (%)\n'+[100,99.95,100,99.96,99.9,99.25,98.2,98,98.17,99.3,99.92,99.97,100,99.94,100].map((y,i)=>[0,1,2,3,4,4.4,5,6,7,7.6,8,9,10,11,12][i]+','+y).join('\n')},
  {title:'A repeating signal', at:19.8, file:'repeat', pause:2,
    lecture:'One dip alone could be noise. Watch for the same pattern to repeat throughout this longer observation.',
    text:'Three dips in brightness, at days two, six and ten. Four days separate each pair.',
    csv:'Days,Brightness (%)\n'+Array.from({length:49},(_,i)=>i/4+','+(100-Math.max(0,2-Math.abs((i%16)-8)))).join('\n')},
  {title:'Planet size', at:28, file:'size', pause:5,
    lecture:'For the same star, a larger planet blocks more light. Look at the shape of that relationship.',
    text:'Doubling the planet radius from ten to twenty percent of the star radius increases blocked light from one to four percent.',
    csv:'Radius ratio (%),Light blocked (%)\n'+Array.from({length:21},(_,i)=>i+','+i*i/100).join('\n')},
]
export const ending = 'This is a simplified model. Real observations also include noise and changes in the star itself.'

