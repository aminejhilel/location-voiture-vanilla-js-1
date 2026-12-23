const agence = new Agence("Agence de location ISI3");

agence.ajouterVehicule(new Voiture("12345-A-6", "Dacia", "Logan", 250, 5));
agence.ajouterVehicule(new Voiture("48210-B-1", "Renault", "Clio", 300, 5));
agence.ajouterVehicule(new Voiture("73904-D-8", "Peugeot", "208", 320, 5));
agence.ajouterVehicule(new Voiture("20677-H-26", "Dacia", "Duster", 450, 5));
agence.ajouterVehicule(new Moto("91532-A-40", "Yamaha", "MT-07", 400, 689));
agence.ajouterVehicule(new Moto("36418-B-15", "Honda", "PCX", 180, 125));

agence.ajouterClient(new Client("BM1234", "Brahim Mehdi", 25, "0667939854"));
agence.ajouterClient(new Client("AJ5678", "Achraf Jraifi", 22, "0682587718"));
agence.ajouterClient(new Client("MT9012", "Miloud Tannouch", 25, "0600000003"));

const cleStockage = "location-isi3-donnees";

function sauvegarderEtat() {
    const etat = {
        vehicules: agence.vehicules.map(v => ({
            type: v instanceof Voiture ? "voiture" : "moto",
            immatriculation: v.immatriculation,
            marque: v.marque,
            modele: v.modele,
            prixJour: v.prixJour,
            details: v instanceof Voiture ? v.places : v.cylindree
        })),
        clients: Array.from(agence.clients.values()).map(c => ({
            cin: c.cin,
            nom: c.nom,
            age: c.age,
            telephone: c.telephone
        })),
        contrats: agence.contrats.map(c => ({
            numero: c.numero,
            cinClient: c.client.cin,
            immatriculation: c.vehicule.immatriculation,
            jours: c.jours,
            prixJour: c.prixJour,
            montantHT: c.montantHT,
            penalite: c.penalite,
            termine: c.termine
        }))
    };
    localStorage.setItem(cleStockage, JSON.stringify(etat));
}

function restaurerEtat() {
    const donnees = localStorage.getItem(cleStockage);
    if (donnees === null) {
        return false;
    }

    const etat = JSON.parse(donnees);
    agence.vehicules = etat.vehicules.map(v => v.type === "voiture"
        ? new Voiture(v.immatriculation, v.marque, v.modele, v.prixJour, v.details)
        : new Moto(v.immatriculation, v.marque, v.modele, v.prixJour, v.details));
    agence.clients = new Map(etat.clients.map(c => [
        c.cin,
        new Client(c.cin, c.nom, c.age, c.telephone)
    ]));

    agence.clients.delete("AB1234");
    agence.clients.delete("CD5678");
    agence.ajouterClient(new Client("BM1234", "Brahim Mehdi", 25, "0667939854"));
    agence.ajouterClient(new Client("AJ5678", "Achraf Jraifi", 22, "0682587718"));

    const miloudExiste = Array.from(agence.clients.values()).some(client =>
        client.nom.toLowerCase().includes("miloud tannouch"));
    if (!miloudExiste) {
        agence.ajouterClient(new Client("MT9012", "Miloud Tannouch", 25, "0600000003"));
    }

    agence.contrats = [];
    for (const donneesContrat of etat.contrats) {
        const client = agence.clients.get(donneesContrat.cinClient);
        const vehicule = agence.trouverVehicule(donneesContrat.immatriculation);
        const contrat = agence.louer(client, vehicule, donneesContrat.jours);
        contrat.prixJour = donneesContrat.prixJour;
        contrat.montantHT = donneesContrat.montantHT;
        contrat.penalite = donneesContrat.penalite;
        contrat.termine = donneesContrat.termine;
        if (contrat.termine) {
            vehicule.rendre();
        }
    }
    return true;
}

function valeur(id) {
    return document.getElementById(id).value.trim();
}

function nombre(id) {
    return Number(document.getElementById(id).value);
}

function estEntierEntre(n, min, max) {
    return Number.isInteger(n) && n >= min && n <= max;
}

function formaterPrix(montant) {
    return montant.toFixed(2) + " DH";
}

const lettresArabes = { A: "أ", B: "ب", D: "د", H: "هـ", W: "و", T: "ط" };

// "12345-A-6" devient 12345 | أ | 6, comme sur une plaque marocaine
function decouperPlaque(immatriculation) {
    let parties = immatriculation.split("-");
    if (parties.length === 3) {
        parties[1] = lettresArabes[parties[1]] || parties[1];
    }
    return parties;
}

// pour les listes et les messages (\u200E garde l'ordre de gauche à droite)
function textePlaque(immatriculation) {
    return decouperPlaque(immatriculation).join("\u200E | ");
}

function htmlPlaque(immatriculation) {
    let parties = decouperPlaque(immatriculation).map(p => `<bdi>${p}</bdi>`).join("");
    return `<span class="plaque" dir="ltr">${parties}</span>`;
}

function pluriel(n, mot) {
    return n + " " + mot + (n > 1 ? "s" : "");
}

function afficherMessage(id, texte, type) {
    let zone = document.getElementById(id);
    zone.textContent = texte;
    zone.className = "message " + type;
}

function remplirListe(id, elements, texteVide) {
    let liste = document.getElementById(id);
    if (elements.length === 0) {
        liste.innerHTML = `<option value="">${texteVide}</option>`;
        return;
    }
    liste.innerHTML = elements.map(e => `<option value="${e.valeur}">${e.texte}</option>`).join("");
}

function vehiculesAffiches() {
    let marque = valeur("filtre-marque");
    let etat = valeur("filtre-etat");
    let tri = valeur("tri-prix");
    let liste;
    if (marque !== "") {
        liste = agence.rechercherParMarque(marque);
        if (tri !== "") {
            liste.sort((a, b) => a.prixJour - b.prixJour);
        }
    } else if (tri !== "") {
        liste = agence.trierParPrix();
    } else {
        liste = agence.vehicules;
    }
    if (tri === "decroissant") {
        liste.reverse();
    }
    if (etat === "disponibles") {
        liste = liste.filter(v => v.disponible);
    }
    if (etat === "loues") {
        liste = liste.filter(v => !v.disponible);
    }
    return liste;
}

function afficherVehicules() {
    let corps = document.getElementById("corps-vehicules");
    if (corps === null) {
        return;
    }
    let liste = vehiculesAffiches();
    if (liste.length === 0) {
        corps.innerHTML = `<tr><td colspan="6" class="vide">Aucun véhicule</td></tr>`;
        return;
    }
    corps.innerHTML = liste.map(v => `
        <tr>
            <td data-label="Immatriculation">${htmlPlaque(v.immatriculation)}</td>
            <td data-label="Modèle">${v.marque} ${v.modele}</td>
            <td data-label="Type">${v.details()}</td>
            <td data-label="Prix par jour" class="prix">${v.prixJour} DH</td>
            <td data-label="État"><span class="etat ${v.disponible ? "libre" : "loue"}">${v.disponible ? "Disponible" : "Loué"}</span></td>
            <td class="actions"><button type="button" class="bouton-lien danger" data-supprimer="${v.immatriculation}" ${v.disponible ? "" : "disabled"}>Supprimer</button></td>
        </tr>`).join("");
}

function afficherClients() {
    let corps = document.getElementById("corps-clients");
    if (corps === null) {
        return;
    }
    let lignes = [];
    for (const client of agence.clients.values()) {
        lignes.push(`
        <tr>
            <td data-label="CIN"><strong>${client.cin}</strong></td>
            <td data-label="Nom">${client.nom}</td>
            <td data-label="Âge">${client.age} ans</td>
            <td data-label="Téléphone">${client.telephone}</td>
        </tr>`);
    }
    corps.innerHTML = lignes.length === 0 ? `<tr><td colspan="4" class="vide">Aucun client</td></tr>` : lignes.join("");
}

function afficherContrats() {
    let corps = document.getElementById("corps-contrats");
    if (corps === null) {
        return;
    }
    if (agence.contrats.length === 0) {
        corps.innerHTML = `<tr><td colspan="7" class="vide">Aucun contrat</td></tr>`;
        return;
    }
    corps.innerHTML = agence.contrats.map(c => `
        <tr>
            <td data-label="N°">${c.numero}</td>
            <td data-label="Client">${c.client.nom}</td>
            <td data-label="Véhicule">${c.vehicule.marque} ${c.vehicule.modele}</td>
            <td data-label="Jours">${c.jours}</td>
            <td data-label="Total" class="prix">${formaterPrix(c.total())}</td>
            <td data-label="État"><span class="etat ${c.termine ? "termine" : "en-cours"}">${c.termine ? "Terminé" : "En cours"}</span></td>
            <td class="actions"><button type="button" class="bouton-lien" data-facture="${c.numero}">Facture</button></td>
        </tr>`).join("");
}

function afficherStatistiques() {
    if (document.getElementById("stat-disponibles") === null) {
        return;
    }
    let disponibles = agence.vehiculesDisponibles().length;
    let loues = agence.vehicules.length - disponibles;
    let enCours = agence.contrats.filter(c => !c.termine).length;
    document.getElementById("stat-disponibles").textContent = disponibles + " / " + agence.vehicules.length;
    document.getElementById("stat-loues").textContent = pluriel(loues, "loué");
    document.getElementById("stat-clients").textContent = agence.clients.size;
    document.getElementById("stat-marques").textContent = pluriel(agence.marques().size, "marque");
    document.getElementById("stat-en-cours").textContent = enCours;
    document.getElementById("stat-contrats").textContent = pluriel(agence.contrats.length, "contrat") + " au total";
    document.getElementById("stat-revenu").textContent = formaterPrix(agence.revenuTotal());
}

function remplirListes() {
    let filtre = document.getElementById("filtre-marque");
    if (filtre !== null) {
        let marqueChoisie = filtre.value;
        let options = [`<option value="">Toutes les marques</option>`];
        for (const marque of agence.marques()) {
            options.push(`<option value="${marque}">${marque}</option>`);
        }
        filtre.innerHTML = options.join("");
        if (agence.marques().has(marqueChoisie)) {
            filtre.value = marqueChoisie;
        }
    }

    if (document.getElementById("prix-vehicule") !== null) {
        remplirListe("prix-vehicule", agence.vehicules.map(v => ({
            valeur: v.immatriculation,
            texte: `${textePlaque(v.immatriculation)} : ${v.marque} ${v.modele} (${v.prixJour} DH)`
        })), "Aucun véhicule");
    }

    if (document.getElementById("location-client") !== null) {
        let clients = [];
        for (const client of agence.clients.values()) {
            clients.push({ valeur: client.cin, texte: `${client.cin} : ${client.nom}` });
        }
        remplirListe("location-client", clients, "Aucun client");
    }

    if (document.getElementById("location-vehicule") !== null) {
        remplirListe("location-vehicule", agence.vehiculesDisponibles().map(v => ({
            valeur: v.immatriculation,
            texte: `${v.marque} ${v.modele} (${textePlaque(v.immatriculation)}), ${v.prixJour} DH/jour`
        })), "Aucun véhicule disponible");
    }

    if (document.getElementById("retour-contrat") !== null) {
        remplirListe("retour-contrat", agence.contrats.filter(c => !c.termine).map(c => ({
            valeur: c.vehicule.immatriculation,
            texte: `N°${c.numero} : ${c.client.nom}, ${c.vehicule.marque} ${c.vehicule.modele}, ${c.jours} j`
        })), "Aucun contrat en cours");
    }
}

function afficherEstimation() {
    let zone = document.getElementById("estimation");
    if (zone === null) {
        return;
    }
    let vehicule = agence.trouverVehicule(valeur("location-vehicule"));
    let jours = nombre("location-jours");
    if (vehicule === undefined || !estEntierEntre(jours, 1, 60)) {
        zone.textContent = "";
        return;
    }
    let montantHT = vehicule.calculerPrix(jours);
    let total = montantHT + Contrat.calculerTVA(montantHT);
    zone.innerHTML = `Total estimé <strong>${formaterPrix(total)}</strong> TTC, dont ${formaterPrix(Contrat.calculerTVA(montantHT))} de TVA`;
}

function afficherFacture(contrat) {
    let facture = document.getElementById("facture");
    if (facture === null) {
        return;
    }
    let tva = Contrat.calculerTVA(contrat.montantHT);
    facture.innerHTML = `
        <div class="facture-entete">
            <div>
                <span class="facture-agence">${agence.nom}</span>
                <h3>Facture N°${contrat.numero}</h3>
            </div>
            <span class="etat ${contrat.termine ? "termine" : "en-cours"}">${contrat.termine ? "Terminé" : "En cours"}</span>
        </div>
        <dl class="facture-infos">
            <dt>Client</dt><dd>${contrat.client.nom} (${contrat.client.cin})</dd>
            <dt>Véhicule</dt><dd>${contrat.vehicule.marque} ${contrat.vehicule.modele}, ${htmlPlaque(contrat.vehicule.immatriculation)}</dd>
            <dt>Durée prévue</dt><dd>${pluriel(contrat.jours, "jour")} à ${contrat.prixJour} DH</dd>
        </dl>
        <div class="facture-lignes">
            <div><span>Montant HT</span><span>${formaterPrix(contrat.montantHT)}</span></div>
            <div><span>TVA 20 %</span><span>${formaterPrix(tva)}</span></div>
            <div><span>Pénalité de retard</span><span>${formaterPrix(contrat.penalite)}</span></div>
            <div class="facture-total"><span>Total à payer</span><span>${formaterPrix(contrat.total())}</span></div>
        </div>
        <form method="dialog" class="facture-actions">
            <button type="button" class="bouton" data-enregistrer="${contrat.numero}">Enregistrer</button>
            <button class="bouton-secondaire">Fermer</button>
        </form>`;
    if (!facture.open) {
        facture.showModal();
    }
}

// "Enregistrer" ouvre la fenêtre d'impression : choisir "Enregistrer au format PDF"
function enregistrerFacture(evenement) {
    let numero = evenement.target.dataset.enregistrer;
    if (numero === undefined) {
        return;
    }
    let titre = document.title;
    document.title = "Facture " + numero;
    window.print();
    document.title = titre;
}

function toutAfficher() {
    remplirListes();
    afficherVehicules();
    afficherClients();
    afficherContrats();
    afficherStatistiques();
    afficherEstimation();
}

function ajouterVehicule(evenement) {
    evenement.preventDefault();
    let type = valeur("vehicule-type");
    let immatriculation = valeur("vehicule-immatriculation").toUpperCase();
    let marque = valeur("vehicule-marque");
    let modele = valeur("vehicule-modele");
    let prix = nombre("vehicule-prix");

    if (immatriculation === "" || marque === "" || modele === "") {
        afficherMessage("message-vehicule", "Remplissez tous les champs.", "erreur");
        return;
    }
    if (agence.trouverVehicule(immatriculation) !== undefined) {
        afficherMessage("message-vehicule", "Cette immatriculation existe déjà.", "erreur");
        return;
    }
    if (!estEntierEntre(prix, 50, 5000)) {
        afficherMessage("message-vehicule", "Le prix doit être entre 50 et 5000 DH.", "erreur");
        return;
    }

    let vehicule;
    if (type === "voiture") {
        let places = nombre("vehicule-places");
        if (!estEntierEntre(places, 2, 9)) {
            afficherMessage("message-vehicule", "Le nombre de places doit être entre 2 et 9.", "erreur");
            return;
        }
        vehicule = new Voiture(immatriculation, marque, modele, prix, places);
    } else {
        let cylindree = nombre("vehicule-cylindree");
        if (!estEntierEntre(cylindree, 50, 2000)) {
            afficherMessage("message-vehicule", "La cylindrée doit être entre 50 et 2000 cm3.", "erreur");
            return;
        }
        vehicule = new Moto(immatriculation, marque, modele, prix, cylindree);
    }

    agence.ajouterVehicule(vehicule);
    evenement.target.reset();
    changerType();
    afficherMessage("message-vehicule", "Véhicule ajouté : " + vehicule.marque + " " + vehicule.modele, "succes");
    sauvegarderEtat();
    toutAfficher();
}

function modifierPrix(evenement) {
    evenement.preventDefault();
    let vehicule = agence.trouverVehicule(valeur("prix-vehicule"));
    let prix = nombre("prix-nouveau");
    if (vehicule === undefined) {
        afficherMessage("message-prix", "Choisissez un véhicule.", "erreur");
        return;
    }
    if (!estEntierEntre(prix, 50, 5000)) {
        afficherMessage("message-prix", "Le prix doit être entre 50 et 5000 DH.", "erreur");
        return;
    }
    vehicule.prixJour = prix;
    evenement.target.reset();
    afficherMessage("message-prix", `Prix modifié : ${vehicule.marque} ${vehicule.modele}, ${prix} DH par jour`, "succes");
    sauvegarderEtat();
    toutAfficher();
}

function supprimerVehicule(evenement) {
    let immatriculation = evenement.target.dataset.supprimer;
    if (immatriculation === undefined) {
        return;
    }
    let vehicule = agence.trouverVehicule(immatriculation);
    if (!confirm("Supprimer ce véhicule ?\n" + vehicule.afficher().replace(immatriculation, textePlaque(immatriculation)))) {
        return;
    }
    agence.supprimerVehicule(immatriculation);
    sauvegarderEtat();
    toutAfficher();
}

function ajouterClient(evenement) {
    evenement.preventDefault();
    let cin = valeur("client-cin").toUpperCase();
    let nom = valeur("client-nom");
    let age = nombre("client-age");
    let telephone = valeur("client-telephone");
    let permis = document.getElementById("client-permis").checked;

    if (cin === "" || nom === "" || telephone === "") {
        afficherMessage("message-client", "Remplissez tous les champs.", "erreur");
        return;
    }
    if (agence.clients.has(cin)) {
        afficherMessage("message-client", "Ce client existe déjà.", "erreur");
        return;
    }
    if (!estEntierEntre(age, 1, 100)) {
        afficherMessage("message-client", "L'âge doit être un nombre entre 1 et 100.", "erreur");
        return;
    }
    if (age < 18) {
        afficherMessage("message-client", "Le client doit avoir au moins 18 ans.", "erreur");
        return;
    }
    if (!permis) {
        afficherMessage("message-client", "Le permis est obligatoire pour louer.", "erreur");
        return;
    }

    let client = new Client(cin, nom, age, telephone);
    agence.ajouterClient(client);
    evenement.target.reset();
    afficherMessage("message-client", "Client ajouté : " + client.nom, "succes");
    sauvegarderEtat();
    toutAfficher();
}

function louerVehicule(evenement) {
    evenement.preventDefault();
    let client = agence.clients.get(valeur("location-client"));
    let vehicule = agence.trouverVehicule(valeur("location-vehicule"));
    let jours = nombre("location-jours");

    if (client === undefined) {
        afficherMessage("message-location", "Ajoutez d'abord un client.", "erreur");
        return;
    }
    if (vehicule === undefined || !vehicule.disponible) {
        afficherMessage("message-location", "Aucun véhicule disponible.", "erreur");
        return;
    }
    if (!estEntierEntre(jours, 1, 60)) {
        afficherMessage("message-location", "Le nombre de jours doit être entre 1 et 60.", "erreur");
        return;
    }

    let contrat = agence.louer(client, vehicule, jours);
    afficherMessage("message-location", `Contrat N°${contrat.numero} enregistré : ${formaterPrix(contrat.total())}`, "succes");
    sauvegarderEtat();
    toutAfficher();
}

function retournerVehicule(evenement) {
    evenement.preventDefault();
    let contrat = agence.trouverContratEnCours(valeur("retour-contrat"));
    let joursReels = nombre("retour-jours");

    if (contrat === undefined) {
        afficherMessage("message-retour", "Aucune location en cours.", "erreur");
        return;
    }
    if (!estEntierEntre(joursReels, 1, 365)) {
        afficherMessage("message-retour", "Le nombre de jours doit être entre 1 et 365.", "erreur");
        return;
    }

    contrat.terminer(joursReels);
    afficherMessage("message-retour", `Retour enregistré. Pénalité : ${formaterPrix(contrat.penalite)}`, "succes");
    sauvegarderEtat();
    toutAfficher();
    afficherFacture(contrat);
}

function voirFacture(evenement) {
    let numero = evenement.target.dataset.facture;
    if (numero === undefined) {
        return;
    }
    let contrat = agence.contrats.find(c => c.numero === Number(numero));
    afficherFacture(contrat);
}

function changerType() {
    let estVoiture = valeur("vehicule-type") === "voiture";
    document.getElementById("champ-places").hidden = !estVoiture;
    document.getElementById("champ-cylindree").hidden = estVoiture;
}

function ajouterEvenement(id, evenement, gestionnaire) {
    let element = document.getElementById(id);
    if (element !== null) {
        element.addEventListener(evenement, gestionnaire);
    }
}

ajouterEvenement("form-vehicule", "submit", ajouterVehicule);
ajouterEvenement("form-prix", "submit", modifierPrix);
ajouterEvenement("form-client", "submit", ajouterClient);
ajouterEvenement("form-location", "submit", louerVehicule);
ajouterEvenement("form-retour", "submit", retournerVehicule);
ajouterEvenement("corps-vehicules", "click", supprimerVehicule);
ajouterEvenement("corps-contrats", "click", voirFacture);
ajouterEvenement("facture", "click", enregistrerFacture);
ajouterEvenement("vehicule-type", "change", changerType);
ajouterEvenement("filtre-marque", "change", afficherVehicules);
ajouterEvenement("filtre-etat", "change", afficherVehicules);
ajouterEvenement("tri-prix", "change", afficherVehicules);
ajouterEvenement("location-vehicule", "change", afficherEstimation);
ajouterEvenement("location-jours", "input", afficherEstimation);

if (!restaurerEtat()) {
    sauvegarderEtat();
}
toutAfficher();
