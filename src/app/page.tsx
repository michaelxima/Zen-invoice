import Link from "next/link";

export default function LandingPage() {
  return (
    <main style={{minHeight:"100vh",background:"#070714",color:"#fff",fontFamily:"Inter,system-ui,sans-serif",padding:"48px 24px"}}>
      <nav style={{maxWidth:1100,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <strong style={{fontSize:24}}>Zen-Invoice</strong>
        <span><Link href="/login" style={{color:"#c7c2ff",marginRight:20}}>Sign in</Link><Link href="/login" style={{background:"#5b4bff",color:"#fff",padding:"10px 18px",borderRadius:10,textDecoration:"none"}}>Get started free</Link></span>
      </nav>
      <section style={{maxWidth:900,margin:"90px auto 0",textAlign:"center"}}>
        <h1 style={{fontSize:56,lineHeight:1.05,margin:"0 0 20px"}}>Beautiful invoices, without the busywork.</h1>
        <p style={{fontSize:20,color:"#b8b5d9",lineHeight:1.6}}>Premium templates — including a Scandinavian / Svensk Faktura format with Org.nr, VAT-nr, Bankgiro, Plusgiro, IBAN and OCR reference — live PDF preview, clients, estimates and recurring invoices.</p>
        <div style={{background:"#14122e",border:"2px solid #5b4bff",borderRadius:20,padding:32,margin:"40px auto",maxWidth:640}}>
          <p style={{fontSize:30,fontWeight:800,margin:"0 0 8px"}}>5 free invoices every month</p>
          <p style={{fontSize:22,color:"#d9d6ff",margin:0}}>then <strong style={{color:"#fff"}}>$19.95 per extra invoice</strong></p>
          <p style={{color:"#9d99c9",margin:"14px 0 0"}}>No subscription. No card required to start. Pay only when you need more than 5 invoices in a month.</p>
        </div>
        <Link href="/login" style={{background:"#5b4bff",color:"#fff",padding:"16px 32px",borderRadius:12,textDecoration:"none",fontSize:18,fontWeight:700}}>Create your first invoice free</Link>
        <p style={{marginTop:28}}><Link href="/dashboard" style={{color:"#c7c2ff"}}>Already signed in? Go to your dashboard</Link></p>
      </section>
    </main>
  );
}
