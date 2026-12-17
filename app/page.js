import Link from "next/link";

export default function HomePage() {
  return (
    <section className="sheet home">
      <p className="eyebrow">Clinic desk</p>
      <h1>Book a visit. Keep the directory on the desk.</h1>
      <p className="lede">
        Create an account, log in, and book an appointment. The protected desk also lists people and
        removes an account. Agents can sign up through MCP, log in through MCP or WebMCP, and book
        through both. The directory stays on the page.
      </p>
      <ol className="contents">
        <li>
          <Link href="/signup">
            <span>01</span>
            <strong>Create an account</strong>
            <em>MCP on the API. No browser tool.</em>
          </Link>
        </li>
        <li>
          <Link href="/login">
            <span>02</span>
            <strong>Log in</strong>
            <em>MCP and WebMCP.</em>
          </Link>
        </li>
        <li>
          <Link href="/dashboard">
            <span>03</span>
            <strong>Open the desk</strong>
            <em>Protected. Book with MCP and WebMCP. List and delete stay here.</em>
          </Link>
        </li>
      </ol>
    </section>
  );
}
