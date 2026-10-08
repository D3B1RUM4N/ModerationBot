module.exports = (message) => {


    // Liste de synonymes de "tg"
    const synTG = ['tg', 'ta gueule', 'ta geule', 'ta guele', 'ta geule', 'ta guele', 'tgl', 'ta gueulle', 'ta geull']
    const repTG = ['oe ferme bien ta gueule', 'élégant ça', 'tu me fais de la peine', 'c\'est pas très gentil']
    const synBonjour = ['bjr', 'bonjour', 'bonsoir', 'salut', 'slt', 'wesh', 'hey', 'hello', 'hi', 'coucou']
    const repBonjour = ['Bonjour à toi', 'Salut', 'Coucou', 'Hey', 'Hello', 'Hi', 'Wesh']
    const synMoche = ['moche', 'laid', 'laide', 'laids', 'laides', 'moches', 'laides']
    const repMoche = ['c\'est toi t\'es disgracieux', 'tu devrais te regarder dans un miroir', 'tu es vraiment pas beau', 'tu es laid comme un pou']

    // Si le message contient l'un des synonymes
    if (synTG.some(tg => new RegExp(`\\b${tg}\\b`, 'i').test(message.content))) {
        const randomIndex = Math.floor(Math.random() * repTG.length);
        message.reply(repTG[randomIndex]);
    } else if (synBonjour.some(bonjour => message.content.toLowerCase() === (bonjour))) {
        const randomIndex = Math.floor(Math.random() * repBonjour.length);
        message.reply(repBonjour[randomIndex]);
    } else if (message.content.toLowerCase().endsWith('quoi')) {
        message.reply('FEUR');
    } else if (synMoche.some(moche => message.content.toLowerCase().includes(moche))) {
        const randomIndex = Math.floor(Math.random() * repMoche.length);
        message.reply(repMoche[randomIndex]);
    } else {
        return false;
    }
    return true;
};
