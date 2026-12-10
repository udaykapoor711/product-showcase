import Experience from "@/components/Experience";
import { CommerceProvider } from "@/components/Commerce";
import { BuyBar, CartDrawer, Cursor, Nav, Preloader } from "@/components/Chrome";
import { Hero, Manifesto, Ritual } from "@/components/sections/Story";
import { Attachments, Guide, Technology, Treatments } from "@/components/sections/Learn";
import { Footer, Purchase, Studio, Trust } from "@/components/sections/Shop";

export default function Home() {
  return (
    <CommerceProvider>
      <a href="#buy" className="skip-link">
        Skip to purchase
      </a>
      <Experience />
      <Preloader />
      <Nav />
      <main>
        {/* Intrigue → Desire → Understanding → Trust → Purchase */}
        <Hero />
        <Manifesto />
        <Ritual />
        <Technology />
        <Attachments />
        <Treatments />
        <Guide />
        <Studio />
        <Trust />
        <Purchase />
      </main>
      <Footer />
      <BuyBar />
      <CartDrawer />
      <Cursor />
    </CommerceProvider>
  );
}
