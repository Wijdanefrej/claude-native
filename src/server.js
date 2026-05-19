import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MongoMemoryServer } from 'mongodb-memory-server';

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ─── Modèle Produit ─────────────────────────────────────────────────────────
const productSchema = new mongoose.Schema({
  nom:         { type: String, required: true },
  categorie:   { type: String, required: true },
  prix:        { type: Number, required: true },
  description: { type: String, required: true },
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);

// ─── Seed initial (si la collection est vide) ────────────────────────────────
const initialProducts = [
  { nom: "Sérum à l'Acide Hyaluronique",    categorie: "Soin du visage",       prix: 150, description: "Hydrate intensément la peau et réduit l'apparence des ridules, laissant la peau repulpée." },
  { nom: "Crème Hydratante de Jour",         categorie: "Soin du visage",       prix: 120, description: "Protège la peau contre les agressions extérieures tout en maintenant son hydratation tout au long de la journée." },
  { nom: "Fond de Teint Liquide Matifiant",  categorie: "Maquillage",           prix: 250, description: "Unifie le teint et camoufle les imperfections pour un fini mat et naturel sans effet masque." },
  { nom: "Mascara Volumateur",               categorie: "Maquillage des yeux",  prix: 100, description: "Allonge et épaissit les cils pour un regard intense, sans faire de paquets." },
  { nom: "Eau Micellaire Démaquillante",     categorie: "Nettoyant visage",     prix: 80,  description: "Nettoie en douceur et démaquille efficacement le visage et les yeux sans rincer." },
  { nom: "Gommage Doux pour le Visage",      categorie: "Soin exfoliant",       prix: 130, description: "Élimine les cellules mortes et affine le grain de peau pour un teint plus lumineux." },
  { nom: "Rouge à Lèvres Liquide Longue Tenue", categorie: "Maquillage des lèvres", prix: 180, description: "Offre une couleur intense et mate qui reste en place toute la journée sans dessécher les lèvres." },
  { nom: "Huile Démaquillante",              categorie: "Nettoyant visage",     prix: 160, description: "Dissout le maquillage tenace (même waterproof) tout en nourrissant la peau sans laisser de film gras." },
];

// ─── Connexion MongoDB ──────────────────────────────────────────────────────
async function connectDB() {
  try {
    let mongoUri = process.env.MONGO_URI;

    // Si on veut forcer l'usage d'une base en mémoire ou si c'est la valeur par défaut pour docker
    if (!mongoUri || mongoUri.includes('mongo:27017')) {
      console.log('Démarrage de MongoDB en mémoire (sans installation requise)...');
      const mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
    }

    await mongoose.connect(mongoUri);
    console.log(`Connecté à MongoDB à l'adresse: ${mongoUri}`);

    // Seed data
    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany(initialProducts);
      console.log('Produits initiaux insérés dans MongoDB.');
    }
  } catch (err) {
    console.error('Erreur de connexion MongoDB :', err);
  }
}

connectDB();

// ─── Routes ──────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// GET — Tous les produits
app.get('/api/cosmetics', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur pendant la récupération des produits." });
  }
});

// POST — Ajouter un produit
app.post('/api/cosmetics', async (req, res) => {
  try {
    const { nom, categorie, prix, description } = req.body;

    if (!nom || !categorie || !prix || !description) {
      return res.status(400).json({ error: "Veuillez fournir le nom, la catégorie, le prix et la description." });
    }

    const product = await Product.create({ nom, categorie, prix, description });
    res.json({ success: true, message: "Produit ajouté avec succès!", product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur lors de l'ajout du produit." });
  }
});

// DELETE — Supprimer un produit par son _id MongoDB
app.delete('/api/cosmetics/:id', async (req, res) => {
  try {
    const result = await Product.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({ error: "Produit non trouvé." });
    }

    res.json({ success: true, message: "Produit retiré du stock." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur lors de la suppression." });
  }
});

// ─── Gemini AI ───────────────────────────────────────────────────────────────

function requireApiKey(res) {
  if (process.env.GEMINI_API_KEY) return true;
  res.status(500).json({ error: 'GEMINI_API_KEY est manquant dans le fichier .env.' });
  return false;
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Le champ "message" est obligatoire.' });
    }

    if (!requireApiKey(res)) return;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(message);
    const response = await result.response;
    const text = response.text();

    res.json({ answer: text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur pendant l'appel à l'API Gemini." });
  }
});

// ─── Démarrage ────────────────────────────────────────────────────────────────
app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur lancé sur http://localhost:${port}`);
});


