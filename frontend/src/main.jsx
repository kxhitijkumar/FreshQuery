// frontend/src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import FreshQuery from './FreshQuery'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FreshQuery />
  </StrictMode>
)