import { Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../providers/AuthProvider";
import { MessageProvider } from "../providers/MessageProvider";
import Footer from "./components/Footer";
import Header from "./components/Header";

const poppins = Poppins({
  weight: ["400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
});

export const metadata = {
  title: "Com Amor, IF",
  description: "Incentivando a Organização e Cooperação no IFRN - Campus Lajes",
};

export default function RootLayout({ children }) {
  return (
    <AuthProvider>
      <html lang="pt-BR" className="scroll-smooth">
        <body className={poppins.className}>
          <MessageProvider>
            <div className="flex flex-col min-h-screen">
              <Header />
              <main className="flex-grow">{children}</main>
              <Footer />
            </div>
          </MessageProvider>
        </body>
      </html>
    </AuthProvider>
  );
}
