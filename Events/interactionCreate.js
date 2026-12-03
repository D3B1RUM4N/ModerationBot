const Discord = require('discord.js')
const handleTicket = require('../Functions/handleTicket')
const handleVerification = require('../Functions/handleVerification')
const hasCommandAccess = require('../Functions/hasCommandAccess')

module.exports = async (client, interaction) => {

    if (interaction.type === Discord.InteractionType.ApplicationCommandAutocomplete) {

        let entry = interaction.options.getFocused()

        if (interaction.commandName === "help") {
            const focusedOption = interaction.options.getFocused(true);

            // Autocomplétion de l'option "commande"
            if (focusedOption.name === "commande") {
                let commands = client.commands.filter(cmd => hasCommandAccess(cmd, interaction.user, interaction.member));
                let choices = commands.filter(cmd => cmd.name.toLowerCase().includes(entry.toLowerCase()));
                let results = entry === ""
                    ? commands.map(cmd => ({ name: cmd.name, value: cmd.name }))
                    : choices.map(choice => ({ name: choice.name, value: choice.name }));

                await interaction.respond(results.slice(0, 25));
            }

            // Autocomplétion de l'option "categorie"
            if (focusedOption.name === "categorie") {
                let categories = [...new Set(client.commands.filter(cmd => hasCommandAccess(cmd, interaction.user, interaction.member)).map(cmd => cmd.category))];
                let choices = categories.filter(cat => cat && cat.toLowerCase().includes(entry.toLowerCase()));
                let results = entry === ""
                    ? categories.map(cat => ({ name: cat, value: cat }))
                    : choices.map(choice => ({ name: choice, value: choice }));

                await interaction.respond(results.slice(0, 25));
            }
        }

        if (interaction.commandName === "addworktime") {

            let choices = ["Odin", "Vili", "Vé", "Loki", "Gestion de projet", "Autre"]
            await interaction.respond(entry === "" ? choices.map(choice => ({ name: choice, value: choice })) : choices.filter(choice => choice.includes(entry)).map(choice => ({ name: choice, value: choice })))
        }

        if (interaction.commandName === "recapworktime") {

            let choices = ["Tout", "Odin", "Vili", "Vé", "Loki", "Gestion de projet", "Autre"]
            await interaction.respond(entry === "" ? choices.map(choice => ({ name: choice, value: choice })) : choices.filter(choice => choice.includes(entry)).map(choice => ({ name: choice, value: choice })))
        }
    }

    if (interaction.type === Discord.InteractionType.ApplicationCommand) {
        let command = client.commands.get(interaction.commandName);
        if (!command) return console.log(`Commande introuvable: ${interaction.commandName}`);
        // une erreur dans une commande ne doit pas faire planter le bot
        try {
            await command.run(client, interaction, interaction.options, client.db);
        } catch (err) {
            console.error(`Erreur dans la commande /${interaction.commandName}`, err)
            const reply = { content: "Une erreur est survenue pendant la commande", ephemeral: true }
            const send = interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply)
            await send.catch(() => {})
        }
    }

    if (interaction.isButton()) {
        if (interaction.customId.startsWith("ticket-")) return handleTicket.openTicket(client, interaction)
        if (interaction.customId === "claim_ticket") return handleTicket.claimTicket(client, interaction)
        if (interaction.customId === "close_ticket") return handleTicket.askCloseTicket(client, interaction)
        if (interaction.customId === "close_ticket_confirm") return handleTicket.closeTicket(client, interaction)
        if (interaction.customId === "close_ticket_cancel") return interaction.update({ content: "Fermeture annulée", components: [] })
        if (interaction.customId === "verify_member") return handleVerification(client, interaction)
    }
}
