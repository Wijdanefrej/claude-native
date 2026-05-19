import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

function requireApiKey(res) {
  if (process.env.GEMINI_API_KEY) {
    return true;
  }

  res.status(500).json({
    error: 'GEMINI_API_KEY est manquant dans le fichier .env.'
  });

  return false;
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Le champ "message" est obligatoire.'
      });
    }

    if (!requireApiKey(res)) {
      return;
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(message);
    const response = await result.response;
    const text = response.text();

    res.json({
      answer: text
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Erreur pendant l'appel a l'API Gemini."
    });
  }
});

// Hardcoded initial list of products
let productsList = [
  { id: 1, nom: "Sérum à l'Acide Hyaluronique", categorie: "Soin du visage", prix: 150, description: "Hydrate intensément la peau et réduit l'apparence des ridules, laissant la peau repulpée." },
  { id: 2, nom: "Crème Hydratante de Jour", categorie: "Soin du visage", prix: 120, description: "Protège la peau contre les agressions extérieures tout en maintenant son hydratation tout au long de la journée." },
  { id: 3, nom: "Fond de Teint Liquide Matifiant", categorie: "Maquillage", prix: 250, description: "Unifie le teint et camoufle les imperfections pour un fini mat et naturel sans effet masque." },
  { id: 4, nom: "Mascara Volumateur", categorie: "Maquillage des yeux", prix: 100, description: "Allonge et épaissit les cils pour un regard intense, sans faire de paquets." },
  { id: 5, nom: "Eau Micellaire Démaquillante", categorie: "Nettoyant visage", prix: 80, description: "Nettoie en douceur et démaquille efficacement le visage et les yeux sans rincer." },
  { id: 6, nom: "Gommage Doux pour le Visage", categorie: "Soin exfoliant", prix: 130, description: "Élimine les cellules mortes et affine le grain de peau pour un teint plus lumineux." },
  { id: 7, nom: "Rouge à Lèvres Liquide Longue Tenue", categorie: "Maquillage des lèvres", prix: 180, description: "Offre une couleur intense et mate qui reste en place toute la journée sans dessécher les lèvres." },
  { id: 8, nom: "Huile Démaquillante", categorie: "Nettoyant visage", prix: 160, description: "Dissout le maquillage tenace (même waterproof) tout en nourrissant la peau sans laisser de film gras." }
];

app.get('/api/cosmetics', (req, res) => {
  try {
    res.json({ products: productsList });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur pendant la recuperation des produits cosmetiques." });
  }
});

// Route to add a product
app.post('/api/cosmetics', (req, res) => {
  try {
    const { nom, categorie, prix, description } = req.body;
    
    if (!nom || !categorie || !prix || !description) {
      return res.status(400).json({ error: "Veuillez fournir le nom, la catégorie, le prix et la description." });
    }

    const newId = productsList.length > 0 ? Math.max(...productsList.map(p => p.id)) + 1 : 1;

    productsList.push({
      id: newId,
      nom,
      categorie,
      prix,
      description
    });

    res.json({ success: true, message: "Produit ajouté avec succès!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur lors de l'ajout du produit." });
  }
});

// Route to delete a product (out of stock)
app.delete('/api/cosmetics/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const initialLength = productsList.length;
    productsList = productsList.filter(p => p.id !== id);

    if (productsList.length === initialLength) {
      return res.status(404).json({ error: "Produit non trouvé." });
    }

    res.json({ success: true, message: "Produit retiré du stock." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur lors de la suppression." });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lance sur http://localhost:${port}`);
});
