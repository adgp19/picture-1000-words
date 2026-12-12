export default function Header({ view }) {
  return (
    <>
      <header>
        <h1>A Picture Is Worth <span>1000</span> Words</h1>
        <p>One picture. One thousand words. One story.</p>

        <nav className="topnav">
          <a
            href="/#home"
            id="nav-home"
            className={view === "home" ? "on" : ""}
          >
            About
          </a>

          <a
            href="/#gallery"
            id="nav-gallery"
            className={view !== "home" ? "on" : ""}
          >
            Gallery
          </a>
        </nav>

        <div className="lang">
          🌐 Read in{" "}
          <select
            id="lang"
            className="notranslate"
            translate="no"
            aria-label="Translate this page"
            defaultValue="en"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
            <option value="it">Italiano</option>
            <option value="pt">Português</option>
            <option value="zh-CN">中文 (简体)</option>
            <option value="ja">日本語</option>
            <option value="ko">한국어</option>
            <option value="ar">العربية</option>
            <option value="hi">हिन्दी</option>
            <option value="ru">Русский</option>
          </select>
        </div>

        <div id="google_translate_element"></div>
      </header>

      <div className="strip"></div>
    </>
  );
}
