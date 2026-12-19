import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './styles/app.css'

try { sessionStorage.removeItem('zx:retry') } catch { /* private mode */ }
createRoot(document.getElementById('root')!).render(<App />)
