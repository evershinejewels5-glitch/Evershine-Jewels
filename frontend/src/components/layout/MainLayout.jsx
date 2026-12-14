import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

export default function MainLayout() {
  const { pathname } = useLocation()
  const isProductDetails = pathname.startsWith('/products/')

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5EF] text-[#252525]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <div className={isProductDetails ? 'pb-20 sm:pb-0' : ''}>
        <Footer />
      </div>
    </div>
  )
}
