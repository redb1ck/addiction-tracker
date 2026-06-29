import { useRef, useState } from "react";
import { ArrowRight, BookOpen, ChevronDown, Flame, Quote, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import recoveryIcon from "../assets/photo_5330450513859911161_y.jpg";
import { navigateWithPageTransition } from "../utils/pageTransition";
import "../styles/welcome.css";

function Welcome() {
  const navigate = useNavigate();
  const [isStoryExpanded, setIsStoryExpanded] = useState(false);
  const [storyMaxHeight, setStoryMaxHeight] = useState(210);
  const storyBodyRef = useRef<HTMLDivElement>(null);

  const toggleStory = () => {
    if (isStoryExpanded) {
      setStoryMaxHeight(210);
    } else {
      setStoryMaxHeight(storyBodyRef.current?.scrollHeight || 2400);
    }

    setIsStoryExpanded((expanded) => !expanded);
  };

  return (
    <main className="welcome-page">
      <nav className="welcome-nav">
        <div className="welcome-brand">
          <img src={recoveryIcon} alt="" />
          <span><strong>Трекер зависимостей</strong><small>Redb1ck Team</small></span>
        </div>
        <button onClick={() => navigateWithPageTransition(navigate, "/login")}>Войти</button>
      </nav>

      <section className="welcome-hero">
        <div className="welcome-copy">
          <div className="welcome-badge"><Flame size={14} /> Трекер зависимостей</div>
          <h1>Считай дни.<br /><em>Возвращай контроль.</em></h1>
          <p>
            Отслеживай привычки, сохраняй серии и честно отмечай срывы.
            Без осуждения — только твой реальный прогресс.
          </p>
          <div className="welcome-actions">
            <button className="welcome-login" onClick={() => navigateWithPageTransition(navigate, "/login")}>
              Начать отслеживание <ArrowRight size={18} />
            </button>
            <span><ShieldCheck size={16} /> Подтверждение через Telegram</span>
          </div>
        </div>

      </section>

      <section className={`welcome-story${isStoryExpanded ? " story-expanded" : ""}`}>
        <div className="story-heading">
          <span className="story-icon"><BookOpen size={22} /></span>
          <div>
            <span className="page-kicker">История проекта</span>
            <h2>Не просто счётчик дней.<br />Личная история перемен.</h2>
          </div>
        </div>

        <div className="story-content">
          <Quote size={32} />
          <div
            ref={storyBodyRef}
            className={`story-body${isStoryExpanded ? " expanded" : ""}`}
            style={{ maxHeight: `${storyMaxHeight}px` }}
          >
            <div className="story-text">
              <p>Меня зовут Николай.</p>
              <p>
                Этот проект появился благодаря самому тяжёлому и одновременно самому важному периоду моей жизни.
              </p>
              <p>
                Долгое время я был зависимым человеком. Зависимость забирала у меня всё по чуть-чуть: время, энергию,
                уверенность в себе, возможности и очень много денег. Намного больше, чем мне хотелось бы признать. День
                за днём я отдавал ей ресурсы, которые мог вложить в своё развитие, мечты и будущее.
              </p>
              <p>
                Со временем я понял, что проблема не в обстоятельствах и не в окружающем мире. Проблема была во мне и в
                решениях, которые я принимал каждый день.
              </p>
              <p>
                Более полугода назад я решил полностью изменить свою жизнь. С тех пор я не возвращаюсь к прошлому. Каждый
                новый день стал доказательством того, что человек способен взять контроль над собой обратно, каким бы
                безнадёжным ни казалось положение раньше.
              </p>
              <p>
                За это время я приобрёл гораздо больше, чем потерял: ясную голову, уважение к себе, дисциплину, новые цели
                и понимание того, насколько ценна свобода выбора.
              </p>
              <p>
                В этот же период в моей жизни появился человек, которым я по-настоящему дорожу. Человек, который напоминает
                мне, ради чего стоит становиться лучше. Некоторые люди приходят в нашу жизнь и меняют её сильнее, чем сами
                могут представить.
              </p>
              <p>
                Этот трекер я создаю не как очередной проект. Это символ пути, который я прошёл сам. Пути от зависимости к
                контролю, от оправданий к действиям, от потерь к новым возможностям.
              </p>
              <p>
                Если моя история чему-то и учит, то только одному: никогда не поздно начать заново. Даже после самых тяжёлых
                ошибок.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="story-toggle"
            aria-expanded={isStoryExpanded}
            onClick={toggleStory}
          >
            {isStoryExpanded ? "Свернуть" : "Читать далее"}
            <ChevronDown size={17} />
          </button>
        </div>
      </section>
    </main>
  );
}

export default Welcome;
