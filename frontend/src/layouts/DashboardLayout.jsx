import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  Users,
  UserCheck,
  BarChart3,
  Blocks,
  Vote,
  LogOut,
  Wallet,
  AlertTriangle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWallet } from "../context/WalletContext";

export default function DashboardLayout({ children, title }) {
  const { user, logout } = useAuth();
  const { account, isCorrectNetwork, connectWallet, disconnectWallet ,switchToHardhatNetwork } = useWallet();
  const location = useLocation();
  const navigate = useNavigate();

  const adminNav = [
    { to: "/admin", label: "Overview", icon: LayoutDashboard },
    { to: "/admin/create-election", label: "Create Election", icon: PlusCircle },
    { to: "/admin/candidates", label: "Manage Candidates", icon: Users },
    { to: "/admin/voters", label: "Manage Voters", icon: UserCheck },
    { to: "/results", label: "Election Results", icon: BarChart3 },
    { to: "/transparency", label: "Blockchain Explorer", icon: Blocks }
  ];

  const voterNav = [
    { to: "/voter", label: "Voter Dashboard", icon: Vote },
    { to: "/results", label: "Live Results", icon: BarChart3 },
    { to: "/transparency", label: "Blockchain Explorer", icon: Blocks }
  ];

  const navItems = user?.role === "admin" ? adminNav : voterNav;

  const handleLogout = async() => {
    await disconnectWallet();
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-[#070b14] text-slate-100">
      <aside className="w-64 hidden md:flex flex-col bg-[#0d1424] border-r border-slate-800/80 p-5">
        <Link to="/" className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-600/20">
            BV
          </div>
          <div>
            <div className="font-bold text-white leading-tight">BlockVote</div>
            <div className="text-[11px] text-cyan-400 uppercase tracking-wider">
              {user?.role} Portal
            </div>
          </div>
        </Link>

        <nav className="space-y-1.5 flex-1">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-purple-600/25 to-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 mb-1 truncate">{user?.name}</div>
          <div className="text-[11px] text-slate-500 mb-3 font-mono">{user?.voterId}</div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#0d1424]/90 backdrop-blur border-b border-slate-800/80 px-6 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-white truncate">{title}</h1>

          <div className="flex items-center gap-3">
            {account ? (
              <>
                {!isCorrectNetwork && (
                  <button
                    onClick={switchToHardhatNetwork}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-medium hover:bg-amber-500/25"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Switch to Hardhat (31337)
                  </button>
                )}
                <div className="px-3 py-1.5 rounded-lg bg-[#131d35] border border-cyan-500/30 text-xs font-mono text-cyan-300 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  {account.slice(0, 6)}...{account.slice(-4)}
                </div>
              </>
            ) : (
              <button
                onClick={connectWallet}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:opacity-90 transition"
              >
                <Wallet className="w-3.5 h-3.5" />
                Connect MetaMask
              </button>
            )}
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
