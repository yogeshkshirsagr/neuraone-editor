import Sidebar from "@/components/Sidebar";

export default async function WorkspaceLayout({
  children,
  params,
}) {
  const { workspaceId } = await params;

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        background: "#f8fafc",
      }}
    >
      <Sidebar workspaceId={workspaceId} />

      <main
        style={{
          flex: 1,
          overflow: "hidden",
        }}
      >
        {children}
      </main>
    </div>
  );
}