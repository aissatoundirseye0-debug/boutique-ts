import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, trierProduits, estTri, panierVersTexte, texteVersPanier } from "./outils.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";
import { ajouterAuPanier, retirerDuPanier, nombreArticles, quantiteDans, changerQuantite, codeValide, resumeCommande } from "./panier.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const choixTri = trouver<HTMLSelectElement>("#tri");
const formulairePromo = trouver<HTMLFormElement>("#formulaire-promo");
const champCode = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");

const CLE_PANIER = "boutique-panier";
let codePromo = "";
let tri: Tri = "aucun";
let panier: LignePanier[] = texteVersPanier(localStorage.getItem(CLE_PANIER), catalogue);

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const reste = produit.stock - quantiteDans(panier, produit.id);

  const stock = document.createElement("p");
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = "Ajouter au panier";
  bouton.disabled = reste === 0;

  if (produit.stock === 0) {
    stock.textContent = "Rupture de stock";
    bouton.textContent = "Épuisé";
  } else if (reste === 0) {
    stock.textContent = "Tout le stock est dans votre panier";
    bouton.textContent = "Stock atteint";
  } else if (reste <= 3) {
    stock.textContent = `Plus que ${reste} disponible(s)`;
  } else {
    stock.textContent = `En stock : ${reste}`;
  }

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });

  carte.append(titre, prix, stock, bouton);
  return carte;
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");

  const moins = document.createElement("button");
  moins.type = "button";
  moins.textContent = "-";
  moins.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, -1);
    afficherPanier();
  });

  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  plus.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, 1);
    afficherPanier();
  });

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    afficherPanier();
  });

  const texte = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;
  li.append(moins, ` ${ligne.quantite} `, plus, texte, retirer);
  return li;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  return catalogue.filter(
    (produit) =>
      (categorie === "toutes" || produit.categorie === categorie) &&
      produit.nom.toLowerCase().includes(texte)
  );
}

function afficherCatalogue(): void {
  const produits = trierProduits(produitsAffiches(), tri);
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));

  const resume = resumeCommande(panier, codePromo);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);

  compteur.textContent = String(nombreArticles(panier));
  messageVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;
  localStorage.setItem(CLE_PANIER, panierVersTexte(panier));
  afficherCatalogue();
}

champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);
choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});
boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) {
    panier = [];
    afficherPanier();
  }
});
formulairePromo.addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  codePromo = champCode.value;
  messagePromo.textContent = codeValide(codePromo)
    ? "Code TERANGA10 appliqué : 10 % de remise."
    : "Code inconnu.";
  afficherPanier();
});

afficherPanier();