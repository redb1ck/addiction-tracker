import Sidebar from "./Sidebar";

interface Props {
  children: React.ReactNode;
}

function Layout({ children }: Props) {
  return (
    <div className="layout">
      <Sidebar />

      <main className="page-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;