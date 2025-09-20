import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import gsap from "gsap";
import { useAuthState } from "react-firebase-hooks/auth";
import { auth, provider } from "../lib/firebase";
import { signInWithPopup, signOut } from "firebase/auth";
import axios from "axios";
import Navbar from "../components/Navbar";

export default function PDFGenerator() {
  const [user] = useAuthState(auth);
  const [text, setText] = useState("");
  const [style, setStyle] = useState({});
  const [images, setImages] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);
  const [numberedPoints, setNumberedPoints] = useState(null);
  const [numberLoading, setNumberLoading] = useState(false);
  const previewRef = useRef(null);
  const [loading, setLoading] = useState(false);
  // AI-powered numbered breakdown
  const handleNumberedBreakdown = async () => {
    if (!text.trim()) return;
    setNumberLoading(true);
    try {
  const prompt = `Text: ${text}\nBreak this content into clear, concise, professional numbered points. Return only a valid JSON array of strings, no explanation, no extra text, no markdown, no code block, just the array. Example: [\"1. ...\", \"2. ...\"]`;
      const res = await axios.post(
  "/api/openai",
        {
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_OPENAI_API_KEY}`,
          },
        }
      );
      let output = res.data.choices[0].message.content;
      // Remove code block markers and markdown if present
      output = output.replace(/^```(json)?/i, '').replace(/```$/i, '').trim();
      // Try to extract JSON array from output
      let arr = null;
      try {
        const match = output.match(/\[.*\]/s);
        if (match) output = match[0];
        arr = JSON.parse(output);
      } catch (e) {
        // Try to split lines if not valid JSON
        arr = output.split(/\n|\r/).filter(l => l.trim()).map((l, i) => `${i+1}. ${l.replace(/^\d+\.|^- /, '').trim()}`);
      }
      if (!arr || !Array.isArray(arr) || arr.length === 0) {
        setNumberedPoints(["AI output not recognized. Please try again or rephrase your text."]);
      } else {
        setNumberedPoints(arr);
      }
    } catch {
      setNumberedPoints(["AI service error. Please try again later."]);
    }
    setNumberLoading(false);
  };

  const generateStyle = async () => {
    try {
      const prompt = `Text: ${text}\nGenerate a beautiful, unique theme for a PDF document based on this text. Return a JSON object with these fields: { font, color, background, gradient, border, headingStyles: [{level, color, fontSize, fontWeight}], bodyFontSize, bodyLineHeight, imageStyle: {borderRadius, boxShadow}, extraCSS }. Use modern, attractive, and readable styles. Example: {\n  font: 'Montserrat',\n  color: '#222',\n  background: '#f9fafb',\n  gradient: 'linear-gradient(90deg, #f9fafb 0%, #e0e7ff 100%)',\n  border: '2px solid #6366f1',\n  headingStyles: [{level:1,color:'#6366f1',fontSize:32,fontWeight:'bold'}],\n  bodyFontSize: 18,\n  bodyLineHeight: 1.7,\n  imageStyle: {borderRadius:12,boxShadow:'0 4px 16px #6366f133'},\n  extraCSS: ''\n}`;
      const res = await axios.post(
  "/api/openai",
        {
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_OPENAI_API_KEY}`,
          },
        }
      );
      let output = res.data.choices[0].message.content;
      // Try to extract JSON if model returns extra text
      const match = output.match(/\{[\s\S]*\}/);
      if (match) output = match[0];
      const data = JSON.parse(output);
      return data;
    } catch (e) {
      const fonts = ["Montserrat", "Poppins", "Roboto", "Lato", "Helvetica", "Times", "Courier"];
      const bgColors = ["#f9fafb", "#eef6ff", "#f0fff4", "#fff4e6", "#f3e8ff", "#e0e7ff"];
      const colors = ["#222", "#6366f1", "#0ea5e9", "#f59e42", "#16a34a", "#d97706"];
      return {
        font: fonts[Math.floor(Math.random() * fonts.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        background: bgColors[Math.floor(Math.random() * bgColors.length)],
        gradient: '',
        border: '2px solid #6366f1',
        headingStyles: [{level:1,color:'#6366f1',fontSize:32,fontWeight:'bold'}],
        bodyFontSize: 18,
        bodyLineHeight: 1.7,
        imageStyle: {borderRadius:12,boxShadow:'0 4px 16px #6366f133'},
        extraCSS: ''
      };
    }
  };

  // HuggingFace API for mood/sentiment detection
  const HF_MODEL = "cardiffnlp/twitter-roberta-base-sentiment";
  const getMoodFromText = async (text) => {
    try {
      const res = await axios.post(
        `https://api-inference.huggingface.co/models/${HF_MODEL}`,
        { inputs: text },
        { headers: { Authorization: `Bearer ${process.env.NEXT_PUBLIC_HUGGINGFACE_API_KEY}` } }
      );
      // Example output: [{label: "Positive", score: 0.95}]
      if (res.data && Array.isArray(res.data) && res.data[0]?.label) {
        return res.data[0].label;
      }
      return "Neutral";
    } catch (err) {
      return "Neutral";
    }
  };

  // Use OpenAI to extract keywords/topics for Unsplash
  // Try OpenAI for keywords, fallback to HuggingFace NER if fails
  const getKeywordsFromText = async (text) => {
    // Try OpenAI first
    try {
      const res = await axios.post('/api/openai', {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: `Extract 3-5 most relevant keywords or topics from this text for image search. Return only a JSON array of strings.\nText: ${text}` }],
      });
      let output = res.data.choices[0].message.content;
      const match = output.match(/\[.*\]/s);
      if (match) output = match[0];
      const arr = JSON.parse(output);
      return arr.join(', ');
    } catch {
      // Fallback: HuggingFace NER (dslim/bert-base-NER)
      try {
        const hfRes = await axios.post(
          '/api/huggingface',
          { model: 'dslim/bert-base-NER', inputs: text }
        );
        // Extract unique entity words
        if (Array.isArray(hfRes.data) && hfRes.data[0]?.entity_group) {
          const words = [...new Set(hfRes.data.map(e => e.word))];
          return words.join(', ');
        }
      } catch {}
      return text;
    }
  };

  const fetchImages = async () => {
    try {
      const keywords = await getKeywordsFromText(text);
      const res = await axios.get(
        `https://api.unsplash.com/photos/random?query=${encodeURIComponent(keywords)}&count=3&client_id=${process.env.NEXT_PUBLIC_UNSPLASH_KEY}`
      );
      return res.data.map((img) => img.urls.small);
    } catch {
      return [];
    }
  };

  const handlePreview = async () => {
    if (!text.trim()) return alert("Please enter text");
    setLoading(true);
    const s = await generateStyle();
    const imgs = await fetchImages();
    setStyle(s);
    setImages(imgs);
    setSelectedImages(imgs); // default: all selected
    gsap.fromTo(previewRef.current, { opacity: 0, y: -50 }, { opacity: 1, y: 0, duration: 1 });
    setLoading(false);
  };

  const handleDownload = () => {
    const doc = new jsPDF();
    doc.setFillColor(style.bg || style.background || "#fff");
    doc.rect(0, 0, 210, 297, "F");
    doc.setFont(style.font || "helvetica");
    doc.setTextColor(style.color || "#000");
    doc.setFontSize(style.bodyFontSize || 18);
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 15, 20);

    let y = 80;
    selectedImages.forEach((img) => {
      doc.addImage(img, "JPEG", 15, y, 50, 50);
      y += 60;
    });

    doc.save("AI_Styled.pdf");
  };

  if (!user) return <div className="p-6">Please login to generate PDF</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      
      <div className="max-w-4xl mx-auto bg-white shadow-lg p-6 rounded mt-6">
        <textarea
          className="w-full p-3 border rounded mb-4"
          rows={6}
          placeholder="Enter your text..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex gap-3 mb-4">
          <button onClick={handlePreview} className="bg-green-600 text-white px-4 py-2 rounded">
            {loading ? "Analyzing..." : "Preview"}
          </button>
          <button onClick={handleDownload} className="bg-blue-600 text-white px-4 py-2 rounded">
            Download PDF
          </button>
          <button onClick={() => signOut(auth)} className="bg-red-600 text-white px-4 py-2 rounded">
            Logout
          </button>
          <button onClick={handleNumberedBreakdown} className="bg-indigo-600 text-white px-4 py-2 rounded" disabled={numberLoading}>
            {numberLoading ? "Breaking..." : "AI Numbered Points"}
          </button>
        </div>
        <div
          ref={previewRef}
          className="p-4 border rounded"
          style={{
            ...(style.gradient
              ? { backgroundImage: style.gradient }
              : { background: style.background || style.bg || "#fff" }),
            color: style.color || "#000",
            fontFamily: style.font || "helvetica",
            border: style.border || undefined,
            fontSize: style.bodyFontSize || 18,
            lineHeight: style.bodyLineHeight || 1.7,
            ...((style.extraCSS && typeof style.extraCSS === 'string') ? {cssText: style.extraCSS} : {})
          }}
        >
          {/* Headings, points, styled text rendering */}
          {style.headings && Array.isArray(style.headings) && style.headings.length > 0 ? (
            <>
              {style.headings.map((h, i) => (
                <div
                  key={i}
                  style={{
                    color: h.color || style.color,
                    fontSize: h.fontSize || 24,
                    fontWeight: h.fontWeight || 'bold',
                    textDecoration: h.underline ? 'underline' : undefined,
                    marginBottom: 8,
                  }}
                  className="mb-2"
                >
                  {h.text}
                </div>
              ))}
            </>
          ) : null}
          {/* Points rendering */}
          {style.points && Array.isArray(style.points) && style.points.length > 0 ? (
            <ul className="list-disc pl-6 mb-2">
              {style.points.map((pt, i) => (
                <li key={i} style={{fontWeight: pt.bold ? 'bold' : undefined, textDecoration: pt.underline ? 'underline' : undefined}}>{pt.text}</li>
              ))}
            </ul>
          ) : null}
          {/* Main text rendering with images contextually integrated and styled as round avatars */}
          {numberedPoints ? (
            <ol className="list-decimal pl-6 mb-2">
              {numberedPoints.map((pt, i) => (
                <li key={i} className="mb-1 flex items-center gap-2" style={{fontWeight: 'bold', background: '#f3f4f6', borderRadius: 6, padding: '4px 8px'}}>
                  {pt}
                  {images[i] && selectedImages.includes(images[i]) && (
                    <img src={images[i]} className="w-12 h-12 rounded-full border-4 border-blue-400 shadow-lg object-cover" style={style.imageStyle || {}} alt="contextual" />
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <div style={{fontWeight: style.bold ? 'bold' : undefined, textDecoration: style.underline ? 'underline' : undefined}}>
              {/* Integrate images after every 2-3 sentences if available, styled as round avatars */}
              {(() => {
                if (!text) return "Preview will appear here...";
                const sentences = text.split(/([.!?]\s+)/);
                let imgIdx = 0;
                return sentences.map((seg, idx) => (
                  <span key={idx} style={{marginRight: 2}}>
                    {seg}
                    {(seg.match(/[.!?]$/) && images[imgIdx] && selectedImages.includes(images[imgIdx])) ? (
                      <img src={images[imgIdx++]} className="inline w-12 h-12 mx-1 rounded-full border-4 border-blue-400 shadow-lg object-cover align-middle" style={style.imageStyle || {}} alt="contextual" />
                    ) : null}
                  </span>
                ));
              })()}
            </div>
          )}
          {/* Images with selection and AI border */}
          <div className="flex mt-4 gap-2">
            {images.map((img, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={img}
                  className={`w-16 h-16 rounded border-2 cursor-pointer ${selectedImages.includes(img) ? 'border-blue-500' : 'border-gray-300'}`}
                  style={style.imageStyle || {border: style.imageBorder || '3px solid #6366f1', borderRadius: 12, boxShadow: '0 4px 16px #6366f133'}}
                  onClick={() => {
                    setSelectedImages(selectedImages.includes(img)
                      ? selectedImages.filter(i => i !== img)
                      : [...selectedImages, img]);
                  }}
                  title={selectedImages.includes(img) ? 'Remove from PDF' : 'Add to PDF'}
                />
                {selectedImages.includes(img) && (
                  <span className="absolute top-0 right-0 bg-blue-500 text-white text-xs px-1 rounded-bl">✓</span>
                )}
              </div>
            ))}
          </div>
          <div className="text-xs text-gray-500 mt-2">Click images to select/deselect for PDF</div>
        </div>
      </div>
    </div>
  );
}
