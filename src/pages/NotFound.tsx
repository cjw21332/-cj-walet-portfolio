import Header, { Footer } from '../components/Header'

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="page flex min-h-[78svh] flex-col justify-center pt-16">
        <h1 className="title">Nothing on this part of the counter</h1>
        <p className="mt-4 max-w-[34rem] text-[1.12rem] leading-snug">The page may have moved when the site got its new address. The work is all still here.</p>
        <p className="mt-7 flex flex-wrap gap-3"><a className="btn-primary" href="/work/">See all work</a><a className="btn-quiet" href="/">Go to the start</a></p>
      </main>
      <Footer />
    </>
  )
}
