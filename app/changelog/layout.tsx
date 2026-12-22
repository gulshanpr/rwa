export default function Layout({ children }: LayoutProps<"/changelog">) {
  return <article className="prose max-w-none! pt-8 md:pt-10">{children}</article>;
}
