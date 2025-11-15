import './App.css'
import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from 'next-themes'
import Layout from './components/Layout'
import { NotFoundPage, TodoSandboxPage } from './pages'
function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<TodoSandboxPage />} />
          <Route path="sandbox/todos" element={<TodoSandboxPage />} />
        </Route>
        {/* Catch-all route for 404 errors */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ThemeProvider>
  );
}
export default App

