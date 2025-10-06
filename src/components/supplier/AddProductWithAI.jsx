
import React, { useState, useRef } from 'react';
import { User, Product, Warehouse } from '@/api/entities';
import { InvokeLLM, GenerateImage, UploadFile, ExtractDataFromUploadedFile } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Sparkles, CheckCircle, AlertCircle, Upload, FileSpreadsheet } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";

export default function AddProductWithAI({ onClose, onProductCreated }) {
  const [activeTab, setActiveTab] = useState("single");
  
  // Single product states
  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  
  // CSV upload states
  const [csvFile, setCsvFile] = useState(null);
  const [csvProgress, setCsvProgress] = useState(0);
  const [csvResults, setCsvResults] = useState(null);
  
  // General states
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  
  const fileInputRef = useRef(null);

  React.useEffect(() => {
    const loadWarehouses = async () => {
      try {
        const user = await User.me();
        const warehousesList = await Warehouse.filter({ supplier_id: user.id });
        setWarehouses(warehousesList);
        if (warehousesList.length > 0) {
          setSelectedWarehouse(warehousesList[0].id);
        }
      } catch (error) {
        console.error('Erro ao carregar armazéns:', error);
      }
    };
    loadWarehouses();
  }, []);

  const findSimilarProduct = async (productName) => {
    try {
      const allProducts = await Product.list();
      const nameLower = productName.toLowerCase().trim();
      
      // Look for exact match first
      const exactMatch = allProducts.find(p => p.name.toLowerCase().trim() === nameLower);
      if (exactMatch) return exactMatch.image_url;
      
      // Look for similar products (same key words)
      const keywords = nameLower.split(' ').filter(word => word.length > 3);
      const similar = allProducts.find(p => {
        const productNameLower = p.name.toLowerCase();
        return keywords.length > 0 && keywords.some(keyword => productNameLower.includes(keyword));
      });
      
      return similar?.image_url || null;
    } catch (error) {
      console.error('Erro ao procurar produtos similares:', error);
      return null;
    }
  };

  const generateProductImage = async (productName, category, description) => {
    try {
      let imagePrompt = '';
      
      // Specific prompts by category for better images
      if (category === 'cement' || productName.toLowerCase().includes('cimento')) {
        imagePrompt = `Professional product photo of a cement bag labeled "${productName}". Clean cement bag packaging, construction materials, white background, high quality commercial photography`;
      } else if (category === 'granite' || productName.toLowerCase().includes('granito')) {
        imagePrompt = `Professional product photo of granite cubes or granite material "${productName}". Natural stone construction material, white background, high quality commercial photography`;
      } else if (category === 'tools' || productName.toLowerCase().includes('ferramenta')) {
        imagePrompt = `Professional product photo of construction tool "${productName}". Clean tool on white background, high quality commercial photography, construction equipment`;
      } else if (category === 'sand' || productName.toLowerCase().includes('areia')) {
        imagePrompt = `Professional product photo showing construction sand material "${productName}". Construction materials, aggregate, white background, high quality commercial photography`;
      } else if (category === 'bricks' || productName.toLowerCase().includes('tijolo')) {
        imagePrompt = `Professional product photo of construction bricks "${productName}". Construction materials, building blocks, white background, high quality commercial photography`;
      } else {
        imagePrompt = `Professional product photo of construction material "${productName}" used in ${category}. Description: ${description}. Clean white background, high quality commercial photography, construction materials`;
      }
      
      const result = await GenerateImage({ prompt: imagePrompt });
      return result.url;
    } catch (error) {
      console.error('Erro ao gerar imagem:', error);
      return null;
    }
  };

  const classifyWithAI = async (name, desc) => {
    const classificationPrompt = `
    Você é um especialista em materiais de construção português. Analise o produto:

    Nome: "${name}"
    Descrição: "${desc}"

    Determine:
    1. Se é uma categoria existente: cement, sand, bricks, steel, wood, tools, paint, electrical, plumbing
    2. Se não for, CRIE uma nova categoria em inglês minúsculo (ex: "granite", "tiles", "insulation", "flooring")
    3. Subcategoria específica
    4. Unidade correta

    IMPORTANTE: Se for granito, pedra, azulejos, ou material novo, crie categoria nova!

    Responda APENAS com JSON válido.`;

    const responseSchema = {
      type: "object",
      properties: {
        category: { type: "string" },
        subcategory: { type: "string" },
        unit: { type: "string", enum: ["kg", "m3", "litros", "unidades", "m2", "m", "pacotes", "sacos", "ton"] },
        new_category_created: { type: "boolean" },
        confidence: { type: "number" }
      },
      required: ["category", "unit", "new_category_created"]
    };

    return await InvokeLLM({
      prompt: classificationPrompt,
      response_json_schema: responseSchema
    });
  };

  const handleSingleProduct = async () => {
    if (!productName || !description || !price || !stock || !selectedWarehouse) {
      setFeedback({ type: 'error', message: 'Preencha todos os campos.' });
      return;
    }

    setIsLoading(true);
    setFeedback({ type: 'info', message: 'Passo 1/4: Classificando produto...' });

    try {
      const user = await User.me();
      
      if (!user || (!user.roles?.includes('supplier') && !user.roles?.includes('factory'))) {
        setFeedback({ type: 'error', message: 'Apenas fornecedores podem adicionar produtos.' });
        setIsLoading(false);
        return;
      }

      // Step 1: Classify with AI
      const classification = await classifyWithAI(productName, description);
      
      if (classification.new_category_created) {
        setFeedback({ type: 'info', message: `Passo 2/4: Nova categoria "${classification.category}" criada!` });
      } else {
        setFeedback({ type: 'info', message: `Passo 2/4: Produto classificado como "${classification.category}"` });
      }

      // Step 2: Check for similar products and get image
      let imageUrl = await findSimilarProduct(productName);
      
      if (!imageUrl) {
        setFeedback({ type: 'info', message: 'Passo 3/4: Gerando imagem personalizada...' });
        imageUrl = await generateProductImage(productName, classification.category, description);
      } else {
        setFeedback({ type: 'info', message: 'Passo 3/4: Reutilizando imagem existente...' });
      }

      // Step 3: Create product
      setFeedback({ type: 'info', message: 'Passo 4/4: Criando produto...' });
      
      const productData = {
        name: productName,
        description: description,
        category: classification.category,
        subcategory: classification.subcategory,
        unit: classification.unit,
        price_public: parseFloat(price),
        supplier_id: user.id, // Simplified to always use supplier_id based on outline
        warehouse_id: selectedWarehouse,
        stock_quantity: parseInt(stock),
        image_url: imageUrl,
        approved: true, // As per outline
        visibility: 'public' // As per outline
      };

      const newProduct = await Product.create(productData);

      setFeedback({ 
        type: 'success', 
        message: classification.new_category_created ? 
          `✅ Produto criado com sucesso na nova categoria "${classification.category}"!` :
          `✅ Produto "${productName}" criado com sucesso!`
      });

      // Reset form
      setProductName('');
      setDescription('');
      setPrice('');
      setStock('');

      if (onProductCreated) {
        onProductCreated(newProduct);
      }

    } catch (error) {
      console.error('Erro ao criar produto:', error);
      setFeedback({ type: 'error', message: `Erro: ${error.message}` });
    }

    setIsLoading(false);
  };

  const handleCsvUpload = async () => {
    if (!csvFile) {
      setFeedback({ type: 'error', message: 'Por favor, selecione um ficheiro CSV.' });
      return;
    }

    setIsLoading(true);
    setCsvResults(null);
    setFeedback({ type: 'info', message: 'A fazer upload do ficheiro...' });

    try {
      const user = await User.me();
      if (warehouses.length === 0) throw new Error("Nenhum armazém encontrado. Crie um armazém antes de importar produtos via CSV.");

      const { file_url } = await UploadFile({ file: csvFile });
      
      setFeedback({ type: 'info', message: 'A extrair dados do ficheiro...' });
      const csvSchema = {
          type: "array",
          items: {
              type: "object",
              properties: { 
                name: { type: "string" }, 
                description: { type: "string" }, 
                price: { type: "number" }, 
                stock: { type: "number" }, 
                warehouse_name: { type: "string" } 
              },
              required: ["name", "description", "price", "stock"]
          }
      };

      const extraction = await ExtractDataFromUploadedFile({ file_url, json_schema: csvSchema });
      if (extraction.status !== 'success') throw new Error(extraction.details || "Falha ao extrair dados do CSV.");
      
      const productsFromCsv = extraction.output;
      const warehouseMap = new Map(warehouses.map(w => [w.name.toLowerCase(), w.id]));
      const productsToCreate = [];
      let importedCount = 0;

      for (let i = 0; i < productsFromCsv.length; i++) {
        const p = productsFromCsv[i];
        setCsvProgress(((i + 1) / productsFromCsv.length) * 100);
        setFeedback({ type: 'info', message: `A processar produto ${i + 1}/${productsFromCsv.length}: ${p.name}` });

        try {
          if (!p.name || !p.description || isNaN(parseFloat(p.price)) || isNaN(parseInt(p.stock))) {
            console.warn(`Skipping invalid product data in CSV:`, p);
            continue; 
          }

          const aiResponse = await classifyWithAI(p.name, p.description);
          if (!aiResponse.category) {
            console.warn(`Skipping product "${p.name}" due to AI classification failure.`);
            continue;
          }

          let imageUrl = await findSimilarProduct(p.name);
          if (!imageUrl) {
            imageUrl = await generateProductImage(p.name, aiResponse.category, p.description);
          }

          const warehouseId = p.warehouse_name && warehouseMap.has(p.warehouse_name.toLowerCase()) 
                              ? warehouseMap.get(p.warehouse_name.toLowerCase()) 
                              : warehouses[0].id;

          const supplierIdField = user.roles?.includes('factory') ? 'factory_id' : 'supplier_id';

          productsToCreate.push({
            name: p.name,
            description: p.description,
            price_public: parseFloat(p.price),
            stock_quantity: parseInt(p.stock),
            category: aiResponse.category,
            subcategory: aiResponse.subcategory || '',
            unit: aiResponse.unit,
            image_url: imageUrl,
            warehouse_id: warehouseId,
            [supplierIdField]: user.id,
            approved: false,
            visibility: "public"
          });
          importedCount++;
        } catch (e) { 
          console.error(`Erro ao processar produto ${p.name}:`, e); 
        }
      }

      setFeedback({ type: 'info', message: 'A guardar todos os produtos...' });
      if (productsToCreate.length > 0) {
        await Product.bulkCreate(productsToCreate);
      }

      setCsvProgress(100);
      setFeedback({ type: 'success', message: `✅ Importação concluída! ${importedCount} de ${productsFromCsv.length} produtos foram importados. Aguardam aprovação.` });
      setCsvResults({ total: productsFromCsv.length, imported: importedCount });
      setTimeout(() => { onProductCreated(); onClose(); }, 4000);

    } catch (error) {
      console.error('Erro na importação CSV:', error);
      setFeedback({ type: 'error', message: `Erro na importação: ${error.message}.` });
      setIsLoading(false);
      setCsvProgress(0);
    }
  };

  return (
    <div className="space-y-4 md:space-y-6 py-2 md:py-4">
      {feedback && (
        <Alert variant={feedback.type === 'error' ? 'destructive' : (feedback.type === 'success' ? 'default' : 'default')} className={feedback.type === 'success' ? 'bg-green-50 border-green-200' : ''}>
          {feedback.type === 'success' && <CheckCircle className="h-4 w-4 text-green-600" />}
          {feedback.type === 'error' && <AlertCircle className="h-4 w-4" />}
          {feedback.type === 'info' && <Loader2 className="h-4 w-4 animate-spin" />}
          <AlertTitle className="text-sm md:text-base">{feedback.type === 'error' ? 'Erro' : feedback.type === 'success' ? 'Sucesso' : 'Processando...'}</AlertTitle>
          <AlertDescription className="text-xs md:text-sm">{feedback.message}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="single" disabled={isLoading} className="text-xs md:text-sm">Produto Único</TabsTrigger>
          <TabsTrigger value="csv" disabled={isLoading} className="text-xs md:text-sm">Importar CSV</TabsTrigger>
        </TabsList>
        
        <TabsContent value="single" className="space-y-3 md:space-y-4 pt-4">
          <div>
            <Label htmlFor="product-name" className="text-xs md:text-sm">Nome do Produto</Label>
            <Input id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Ex: Cubo de Granito Cinza 10x10cm" disabled={isLoading} className="text-sm" />
          </div>
          <div>
            <Label htmlFor="product-description" className="text-xs md:text-sm">Descrição</Label>
            <Textarea id="product-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva o produto, usos, marca, etc." disabled={isLoading} rows={3} className="text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <div>
              <Label htmlFor="product-price" className="text-xs md:text-sm">Preço (€)</Label>
              <Input id="product-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="2.50" disabled={isLoading} className="text-sm" />
            </div>
            <div>
              <Label htmlFor="product-stock" className="text-xs md:text-sm">Stock (unidades)</Label>
              <Input id="product-stock" type="number" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="100" disabled={isLoading} className="text-sm" />
            </div>
          </div>
          <div>
            <Label htmlFor="product-warehouse" className="text-xs md:text-sm">Armazém</Label>
            <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse} disabled={isLoading || warehouses.length === 0}>
              <SelectTrigger><SelectValue placeholder="Selecione um armazém" /></SelectTrigger>
              <SelectContent>
                {warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {warehouses.length === 0 && !isLoading && (
              <p className="text-red-500 text-xs mt-1">Nenhum armazém disponível. Por favor, crie um armazém primeiro.</p>
            )}
          </div>
          <div className="flex justify-end gap-2 md:gap-3 pt-4">
            <Button variant="ghost" onClick={onClose} disabled={isLoading} size="sm">Cancelar</Button>
            <Button onClick={handleSingleProduct} disabled={isLoading || warehouses.length === 0} size="sm">
              {isLoading ? <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-2 animate-spin" /> : <Sparkles className="w-3 h-3 md:w-4 md:h-4 mr-2" />}
              Criar com IA
            </Button>
          </div>
        </TabsContent>
        
        <TabsContent value="csv" className="space-y-3 md:space-y-4 pt-4">
          <p className="text-xs md:text-sm text-gray-600">Faça o upload de um ficheiro CSV com as colunas: `name`, `description`, `price`, `stock`, `warehouse_name` (opcional).</p>
          <div className="flex items-center gap-3 md:gap-4">
             <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isLoading} size="sm">
                <Upload className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                Selecionar Ficheiro
            </Button>
            <Input type="file" ref={fileInputRef} onChange={(e) => setCsvFile(e.target.files[0])} accept=".csv" className="hidden" />
            {csvFile && <p className="text-xs md:text-sm font-medium">{csvFile.name}</p>}
          </div>
          {isLoading && activeTab === 'csv' && (
             <div className="w-full">
                <Progress value={csvProgress} className="w-full" />
                <p className="text-xs text-center mt-1">{Math.round(csvProgress)}%</p>
             </div>
          )}
          {csvResults && (
            <Alert>
              <FileSpreadsheet className="h-4 w-4" />
              <AlertTitle className="text-sm md:text-base">Resultado da Importação</AlertTitle>
              <AlertDescription className="text-xs md:text-sm">
                {csvResults.imported} de {csvResults.total} produtos foram importados com sucesso.
              </AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2 md:gap-3 pt-4">
            <Button variant="ghost" onClick={onClose} disabled={isLoading} size="sm">Cancelar</Button>
            <Button onClick={handleCsvUpload} disabled={isLoading || !csvFile || warehouses.length === 0} size="sm">
              {isLoading ? <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-2 animate-spin" /> : <Sparkles className="w-3 h-3 md:w-4 md:h-4 mr-2" />}
              Importar com IA
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
