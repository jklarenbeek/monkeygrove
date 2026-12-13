// Available before the selected course has finished loading.
export const readers = {
  de: {
    title: 'Die Bücherinsel', region: 'Deutsch · Bayern · Klasse 3 bis 7',
    invitation: 'Drei Bücher, drei Gäste und eine Tür, die in deine Tasche passt. Wer liest heute?',
    resume: 'Weiterlesen', add: '+ Neues Profil', start: 'Abenteuer beginnen',
    leave: 'Zum Startbildschirm', back: 'Zurück',
    opening: 'Die Bücher öffnen sich …', error: 'Die Bücher konnten nicht geladen werden.',
    concert: '♫ Die siebte Stimme', guests: 'Gäste aus den Büchern', journal: 'Mein Lesetagebuch · Deutsch',
    alone: 'allein', assisted: 'mit Hilfe', last: 'Zuletzt geübt in Klasse ',
    unlock: 'Lies alle drei Bücher zu Ende, um die achte Tür zu öffnen. Gäste aus anderen Büchern kennen Geheimpfade. Auch Funde aus dem Inselspiel helfen dir.',
    help: 'Ein Tipp oder ein zweiter Versuch zählt als Hilfe. Jede gelöste Aufgabe zählt einmal. Das ist keine Schulempfehlung.',
    empty: 'Hier siehst du nach dem ersten gelösten Rätsel deinen Fortschritt.',
    skills: {
      spell: 'Rechtschreibung', verb: 'Verben', marks: 'Satzzeichen', class: 'Wortarten', syntax: 'Satzglieder',
      meaning: 'Wortschatz', read: 'Textverständnis', source: 'Quellen', order: 'Sätze bauen', edit: 'Überarbeiten',
    },
    music: ['Singende Mühlen', 'Pizzapolka', 'Sternenorgel'],
  },
  ru: {
    title: 'Книжный остров', region: 'Русский язык · Россия · 3–7 классы',
    invitation: 'Три книги. Три гостя. Одна дверь размером с почтовую марку. Кто сегодня читает?',
    resume: 'Продолжить', add: '+ Новый читатель', start: 'Начать приключение',
    leave: 'На главный экран', back: 'Назад',
    opening: 'Открываем книги…', error: 'Не удалось открыть книги. Попробуй ещё раз.',
    concert: '♫ Седьмой голос', guests: 'Гости из книг', journal: 'Мой дневник · Русский язык',
    alone: 'самостоятельно', assisted: 'с помощью', last: 'Класс в последнем задании — ',
    unlock: 'Дочитай три книги, чтобы открыть восьмую дверь. Гости из других книг покажут тайные тропы. Находки с острова тоже пригодятся.',
    help: 'После подсказки или повторной попытки задание попадает в графу «с помощью». Каждое решение учитывается один раз. Школьных оценок здесь нет.',
    empty: 'Реши первую загадку, и здесь появятся твои результаты.',
    skills: {
      spell: 'Орфография', verb: 'Глаголы', marks: 'Знаки препинания', class: 'Части речи', syntax: 'Члены предложения',
      meaning: 'Значение слов', read: 'Понимание текста', source: 'Источники', order: 'Собери фразу', edit: 'Правка текста',
    },
    music: ['Поющие мельницы', 'Полька с пиццей', 'Звёздный орган'],
  },
};

export const libraryLabels = {
  ...readers,
  nl: {
    title: 'Het boekeneiland', region: 'Nederlands · Groep 6 tot en met 8',
    invitation: 'Drie boeken, drie gasten en een deur die in je zak past. Wie leest er vandaag?',
    resume: 'Verder lezen', add: '+ Nieuwe lezer', start: 'Begin het avontuur', leave: 'Terug naar het begin',
  },
  en: {
    title: 'Storybook Island', region: 'New Zealand · Years 5–8',
    invitation: 'Three books, three guests and a door that fits in your pocket. Who’s reading today?',
    resume: 'Keep reading', add: '+ New reader', start: 'Start the adventure', leave: 'Back to the start',
  },
};
