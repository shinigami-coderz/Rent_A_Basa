import { Navbar, Footer } from "@/components/layout";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar />
      <main className="flex-1 max-w-[860px] w-full mx-auto px-6 sm:px-10 py-14">
        <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 shadow-xs space-y-5">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14231f]">
            Contact Rent_A_Basa
          </h1>
          <p className="text-sm text-[#52625c] leading-relaxed">
            Have questions about NID verification, tenancy records, or reporting an issue? Reach our platform support team.
          </p>
          <div className="rounded-2xl bg-[#f6f3ec] border border-[#efeadd] p-5 text-sm space-y-2">
            <p>
              <strong>Support Email:</strong> support@rentabasa.local
            </p>
            <p>
              <strong>Location:</strong> Dhaka, Bangladesh
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
