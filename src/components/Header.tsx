import React from "react";
import { Menu, X, LogIn, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import logoImg from "@/assets/images/logo.png";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { label: "Home", href: "#home" },
    { label: "About", href: "#about" },
    { label: "Events", href: "#events" },
    { label: "Programs", href: "#programs" },
    { label: "Team", href: "#team" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#FFFDF5] border-b-2 border-[#1E293B] py-3 shadow-[0_4px_0px_0px_#1E293B]"
          : "bg-transparent py-5"
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between">

          {/* Logo */}
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => navigate("/")}
          >
            <img
              src={logoImg}
              alt="IEDC CEM Logo"
              className="h-10 w-auto object-contain hover-wiggle"
            />
            <span
              className="font-bold tracking-tight text-base hidden sm:block"
              style={{ fontFamily: "'Outfit', sans-serif", color: "#1E293B" }}
            >
              IEDC <span style={{ color: "#8B5CF6" }}>Venture Hub</span>
            </span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200 hover:bg-[#8B5CF6] hover:text-white"
                style={{ color: "#1E293B", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <button
                  onClick={() => navigate("/dashboard")}
                  className="btn-outline text-sm px-4 py-2"
                >
                  Dashboard
                </button>
                <button
                  onClick={signOut}
                  className="btn-outline text-sm px-4 py-2 flex items-center gap-2"
                >
                  <LogOut size={14} /> Logout
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate("/login")}
                  className="btn-outline text-sm px-4 py-2"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate("/register")}
                  className="btn-candy text-sm px-5 py-2.5"
                >
                  Join IEDC
                  <span className="w-5 h-5 bg-white rounded-full flex items-center justify-center ml-1">
                    <LogIn size={10} style={{ color: "#8B5CF6" }} />
                  </span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Toggle */}
          <button
            className="md:hidden p-2 rounded-full border-2 border-[#1E293B] hover:bg-[#FBBF24] transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            isMenuOpen ? "max-h-screen opacity-100 mt-4" : "max-h-0 opacity-0"
          }`}
        >
          <nav
            className="flex flex-col gap-2 py-4 border-t-2 border-[#1E293B]"
            style={{ background: "#FFFDF5" }}
          >
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className="px-4 py-3 text-base font-semibold rounded-xl hover:bg-[#8B5CF6] hover:text-white transition-all"
                style={{ color: "#1E293B", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {link.label}
              </a>
            ))}
            <div className="pt-4 flex flex-col gap-3">
              {user ? (
                <>
                  <button
                    onClick={() => { navigate("/dashboard"); setIsMenuOpen(false); }}
                    className="btn-outline w-full justify-center"
                  >
                    Dashboard
                  </button>
                  <button
                    onClick={() => { signOut(); setIsMenuOpen(false); }}
                    className="btn-outline w-full justify-center"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { navigate("/login"); setIsMenuOpen(false); }}
                    className="btn-outline w-full justify-center"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => { navigate("/register"); setIsMenuOpen(false); }}
                    className="btn-candy w-full justify-center"
                  >
                    Join IEDC
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;
