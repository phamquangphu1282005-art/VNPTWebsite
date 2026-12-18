import { Outlet } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import ChatWidget from '../components/ChatWidget'

function MainLayout() {
  return (
    <>
      <div className="website">
        <Header />

        <main>
          <Outlet />
        </main>

        <Footer />
      </div>

      <ChatWidget />
    </>
  )
}

export default MainLayout
