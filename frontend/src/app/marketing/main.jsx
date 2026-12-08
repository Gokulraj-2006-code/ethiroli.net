import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/responsive.css'
import './styles/storefront-refresh.css'
import App from './App.jsx'
import ErrorBoundary from './components/shared/ErrorBoundary'
import { registerServiceWorker } from '../../utils/registerServiceWorker'

registerServiceWorker()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
