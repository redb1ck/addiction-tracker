interface HeaderProps {
  darkMode: boolean;

  setDarkMode:
    (value: boolean) => void;

  openModal: () => void;
}

function Header({
  darkMode,
  setDarkMode,
  openModal,
}: HeaderProps) {

  return (
    <div className="header">

      <h1>
        Трекер зависимостей
      </h1>

      <div className="header-buttons">

        <button
          className="theme-btn"
          onClick={() =>
            setDarkMode(!darkMode)
          }
        >
          {darkMode ? "☀️" : "🌙"}
        </button>

        <button
          className="add-btn"
          onClick={openModal}
        >
          + Добавить
        </button>

      </div>

    </div>
  );
}

export default Header;