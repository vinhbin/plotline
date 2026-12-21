import React from 'react'
import {createRoot} from 'react-dom/client'
import {Reader} from '../../capture/ChartCamera.jsx'
createRoot(document.querySelector('#app')).render(<Reader/>)
