
import React, { useState, useEffect } from "react";
import { User, Product } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Package, Upload, Info } from "lucide-react";

export default function AddProductPage() {
  const [searchParams] = useSearchParams();
  const editingProductId = searchParams.get('edit');
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(null);
  const [productData, setProductData] = useState({
    name: "",
    description: "",
    category: "",
    subcategory: "",
    unit: "unidades",
    product_type: "",
    sand_type: "",
    granulometry: "",
    brick_type: "",
    steel_type: "",
    price_public: "",
    price_company: "",
    price_supplier: "",
    weight: "",
    volume: "",
    dimensions: { length: "", width: "", height: "" },
    units_per_pallet: "",
    requires_crane: false,
    requires_scale: false,
    stock_quantity: "",
    image_url: "",
    visibility: "public",
    certifications: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoadingPage, setIsLoadingPage] = useState(true);

  const allCertifications = ["CE", "ISO 9001", "ISO 14001", "Produto Nacional"];

  const categories = [
    { value: "cement", label: "Cimento e Argamassa" },
    { value: "sand", label: "Areia e Brita" },
    { value: "bricks", label: "Tijolos e Blocos" },
    { value: "steel", label: "Ferro e Aço" },
    { value: "wood", label: "Madeira" },
    { value: "tools", label: "Ferramentas" },
    { value: "paint", label: "Tintas" },
    { value: "electrical", label: "Material Elétrico" },
    { value: "plumbing", label: "Material Hidráulico" }
  ];

  const sandTypes = [
      { value: "de_rio", label: "Areia de Rio"},
      { value: "de_pedreira", label: "Areia de Pedreira / Brita"}
  ];
  const granulometries = [
      { value: "fina", label: "Fina"},
      { value: "media", label: "Média"},
      { value: "grossa", label: "Grossa"}
  ];
  const cementTypes = [
      { value: "32.5N", label: "32.5 N"},
      { value: "42.5N", label: "42.5 N"},
      { value: "32.5R", label: "32.5 R (Alta Resistência Inicial)"},
      { value: "42.5R", label: "42.5 R (Alta Resistência Inicial)"},
      { value: "52.5N", label: "52.5 N"},
      { value: "cimento_branco", label: "Cimento Branco"},
      { value: "cimento_cola", label: "Cimento-Cola"},
  ];
  const brickTypes = [
    { value: "maciço", label: "Maciço" },
    { value: "ceramico_furado", label: "Cerâmico Furado" },
    { value: "bloco_betão", label: "Bloco de Betão" },
    { value: "tijolo_refratário", label: "Tijolo Refratário" },
  ];
  const steelTypes = [
      { value: "varão", label: "Varão" },
      { value: "malha_electrossoldada", label: "Malha Electrossoldada" },
      { value: "perfil", label: "Perfil" },
      { value: "chapa", label: "Chapa" },
  ];
  const productUnits = [
    { value: "unidades", label: "Unidades (un)" },
    { value: "kg", label: "Quilogramas (kg)" },
    { value: "sacos", label: "Sacos" },
    { value: "m", label: "Metros (m)" },
    { value: "m2", label: "Metros Quadrados (m²)" },
    { value: "m3", label: "Metros Cúbicos (m³)" },
    { value: "litros", label: "Litros (L)" },
    { value: "pacotes", label: "Pacotes" },
  ];

  useEffect(() => {
    const initialize = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        const userRoles = user.approved_roles || [];
        if (!userRoles.includes('supplier') && !userRoles.includes('factory')) {
          navigate(createPageUrl("Home"));
          return;
        }

        if (editingProductId) {
          const existingProducts = await Product.filter({ id: editingProductId });
          if (existingProducts && existingProducts.length > 0) {
            const productToEdit = existingProducts[0];
            // Check ownership
            const supplierIdField = user.approved_roles?.includes('factory') ? 'factory_id' : 'supplier_id';
            if(productToEdit[supplierIdField] === user.id) {
                setProductData({
                    ...productToEdit,
                    price_public: productToEdit.price_public || '',
                    price_company: productToEdit.price_company || '',
                    price_supplier: productToEdit.price_supplier || '',
                    weight: productToEdit.weight || '',
                    volume: productToEdit.volume || '',
                    stock_quantity: productToEdit.stock_quantity || '',
                    units_per_pallet: productToEdit.units_per_pallet || '',
                    dimensions: {
                        length: productToEdit.dimensions?.length || '',
                        width: productToEdit.dimensions?.width || '',
                        height: productToEdit.dimensions?.height || ''
                    },
                    certifications: productToEdit.certifications || []
                });
            } else {
                // Not owner, redirect
                navigate(createPageUrl("Dashboard"));
            }
          } else {
              // Product not found, navigate away
              navigate(createPageUrl("Dashboard"));
          }
        }
      } catch (error) {
        navigate(createPageUrl("Home"));
      } finally {
        setIsLoadingPage(false);
      }
    };

    initialize();
  }, [navigate, editingProductId]);

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setProductData(prev => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value }
      }));
    } else {
      setProductData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleCertificationChange = (cert) => {
    setProductData(prev => {
      const newCerts = prev.certifications.includes(cert)
        ? prev.certifications.filter(c => c !== cert)
        : [...prev.certifications, cert];
      return { ...prev, certifications: newCerts };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    setIsSubmitting(true);
    setMessage("");
    try {
      const supplierIdField = currentUser.approved_roles?.includes('factory') ? 'factory_id' : 'supplier_id';
      
      const productToSave = {
        ...productData,
        [supplierIdField]: currentUser.id,
        price_public: parseFloat(productData.price_public) || 0,
        price_company: productData.price_company ? parseFloat(productData.price_company) : null,
        price_supplier: productData.price_supplier ? parseFloat(productData.price_supplier) : null,
        weight: productData.weight ? parseFloat(productData.weight) : null,
        volume: productData.volume ? parseFloat(productData.volume) : null,
        stock_quantity: productData.stock_quantity ? parseInt(productData.stock_quantity) : 0,
        units_per_pallet: productData.units_per_pallet ? parseInt(productData.units_per_pallet) : null,
        dimensions: {
          length: productData.dimensions.length ? parseFloat(productData.dimensions.length) : null,
          width: productData.dimensions.width ? parseFloat(productData.dimensions.width) : null,
          height: productData.dimensions.height ? parseFloat(productData.dimensions.height) : null
        },
        approved: false // Always requires re-approval on edit
      };

      // Clean up category-specific fields
      if (productData.category !== 'cement') delete productToSave.product_type;
      if (productData.category !== 'sand') {
        delete productToSave.sand_type;
        delete productToSave.granulometry;
      }
      if (productData.category !== 'bricks') delete productToSave.brick_type;
      if (productData.category !== 'steel') delete productToSave.steel_type;
      
      if (editingProductId) {
        await Product.update(editingProductId, productToSave);
        setMessage("Produto atualizado com sucesso! Aguardando reaprovação do administrador.");
      } else {
        await Product.create(productToSave);
        setMessage("Produto criado com sucesso! Aguardando aprovação do administrador.");
      }
      
      setTimeout(() => {
        navigate(createPageUrl("Dashboard"));
      }, 2000);
      
      // Reset form only on successful creation, not on edit
      if (!editingProductId) {
        setProductData({
            name: "",
            description: "",
            category: "",
            subcategory: "",
            unit: "unidades",
            product_type: "",
            sand_type: "",
            granulometry: "",
            brick_type: "",
            steel_type: "",
            price_public: "",
            price_company: "",
            price_supplier: "",
            weight: "",
            volume: "",
            dimensions: { length: "", width: "", height: "" },
            units_per_pallet: "",
            requires_crane: false,
            requires_scale: false,
            stock_quantity: "",
            image_url: "",
            visibility: "public",
            certifications: []
        });
      }
      
    } catch (error) {
      setMessage(`Erro ao ${editingProductId ? 'atualizar' : 'criar'} produto. Tente novamente.`);
      console.error("Erro:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingPage || !currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Package className="w-8 h-8 text-blue-600" />
            {editingProductId ? 'Editar Produto' : 'Adicionar Produto'}
          </h1>
          <p className="text-gray-600">{editingProductId ? 'Atualize os detalhes do seu produto.' : 'Adicione um novo produto ao seu catálogo.'}</p>
        </div>

        <Alert className="mb-6 bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-700" />
          <AlertTitle className="text-blue-800 font-semibold">Importante</AlertTitle>
          <AlertDescription className="text-blue-700">
            O preço do produto não deve incluir custos de transporte. O custo de entrega será calculado à parte com base nas configurações do seu armazém.
          </AlertDescription>
        </Alert>

        {message && (
          <Alert className={`mb-6 ${message.includes('sucesso') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <AlertDescription className={message.includes('sucesso') ? 'text-green-800' : 'text-red-800'}>
              {message}
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Informações Básicas */}
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Nome do Produto *</Label>
                  <Input
                    id="name"
                    value={productData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Ex: Cimento Portland CP II"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="unit">Unidade de Venda *</Label>
                  <Select value={productData.unit} onValueChange={(value) => handleInputChange('unit', value)} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a unidade" />
                    </SelectTrigger>
                    <SelectContent>
                      {productUnits.map(unit => (
                        <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="category">Categoria *</Label>
                <Select value={productData.category} onValueChange={(value) => handleInputChange('category', value)} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {productData.category === 'cement' && (
                <div>
                  <Label htmlFor="product_type">Tipo de Cimento *</Label>
                  <Select value={productData.product_type} onValueChange={(value) => handleInputChange('product_type', value)} required>
                    <SelectTrigger><SelectValue placeholder="Selecione o tipo de cimento" /></SelectTrigger>
                    <SelectContent>
                      {cementTypes.map(ct => (
                        <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              {productData.category === 'sand' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="sand_type">Tipo de Areia/Brita *</Label>
                        <Select value={productData.sand_type} onValueChange={(value) => handleInputChange('sand_type', value)} required>
                            <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                            <SelectContent>
                                {sandTypes.map(st => (
                                    <SelectItem key={st.value} value={st.value}>{st.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label htmlFor="granulometry">Granulometria *</Label>
                         <Select value={productData.granulometry} onValueChange={(value) => handleInputChange('granulometry', value)} required>
                            <SelectTrigger><SelectValue placeholder="Selecione a granulometria" /></SelectTrigger>
                            <SelectContent>
                                {granulometries.map(g => (
                                    <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
              )}

              {productData.category === 'bricks' && (
                <div>
                  <Label htmlFor="brick_type">Tipo de Tijolo/Bloco *</Label>
                  <Select value={productData.brick_type} onValueChange={(value) => handleInputChange('brick_type', value)} required>
                    <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                    <SelectContent>
                      {brickTypes.map(bt => (
                        <SelectItem key={bt.value} value={bt.value}>{bt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {productData.category === 'steel' && (
                <div>
                  <Label htmlFor="steel_type">Tipo de Aço *</Label>
                  <Select value={productData.steel_type} onValueChange={(value) => handleInputChange('steel_type', value)} required>
                    <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                    <SelectContent>
                      {steelTypes.map(st => (
                        <SelectItem key={st.value} value={st.value}>{st.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={productData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Descreva o produto detalhadamente..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="image_url">URL da Imagem</Label>
                <Input
                  id="image_url"
                  type="url"
                  value={productData.image_url}
                  onChange={(e) => handleInputChange('image_url', e.target.value)}
                  placeholder="https://exemplo.com/imagem.jpg"
                />
              </div>
            </CardContent>
          </Card>

          {/* Preços */}
          <Card>
            <CardHeader>
              <CardTitle>Preços</CardTitle>
            </CardHeader>
            <Alert className="mx-6 mb-4 bg-yellow-50 border-yellow-200 text-yellow-800">
                <Info className="h-4 w-4 text-yellow-700" />
                <AlertTitle className="text-yellow-800 font-semibold">Orientações de Preço</AlertTitle>
                <AlertDescription className="text-yellow-700">
                    O <strong>Preço Público</strong> é o valor final para clientes comuns. O <strong>Preço para Empresas</strong> e <strong>Preço para Fornecedores</strong> são opcionais e aplicam-se a tipos específicos de clientes.
                </AlertDescription>
            </Alert>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="price_public">Preço Público (€) *</Label>
                  <Input
                    id="price_public"
                    type="number"
                    step="0.01"
                    value={productData.price_public}
                    onChange={(e) => handleInputChange('price_public', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="price_company">Preço para Empresas (€)</Label>
                  <Input
                    id="price_company"
                    type="number"
                    step="0.01"
                    value={productData.price_company}
                    onChange={(e) => handleInputChange('price_company', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="price_supplier">Preço para Fornecedores (€)</Label>
                  <Input
                    id="price_supplier"
                    type="number"
                    step="0.01"
                    value={productData.price_supplier}
                    onChange={(e) => handleInputChange('price_supplier', e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Especificações Técnicas e Certificações */}
          <Card>
            <CardHeader>
              <CardTitle>Especificações Técnicas e Certificações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="weight">Peso (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.01"
                    value={productData.weight}
                    onChange={(e) => handleInputChange('weight', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="volume">Volume (m³)</Label>
                  <Input
                    id="volume"
                    type="number"
                    step="0.01"
                    value={productData.volume}
                    onChange={(e) => handleInputChange('volume', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="stock_quantity">Quantidade em Estoque</Label>
                  <Input
                    id="stock_quantity"
                    type="number"
                    value={productData.stock_quantity}
                    onChange={(e) => handleInputChange('stock_quantity', e.target.value)}
                  />
                </div>
                 <div>
                  <Label htmlFor="units_per_pallet">Unidades por Palete</Label>
                  <Input
                    id="units_per_pallet"
                    type="number"
                    value={productData.units_per_pallet}
                    onChange={(e) => handleInputChange('units_per_pallet', e.target.value)}
                    placeholder="Ex: 60"
                  />
                </div>
              </div>

              <div>
                <Label>Dimensões (cm)</Label>
                <div className="grid grid-cols-3 gap-4 mt-2">
                  <Input
                    placeholder="Comprimento"
                    type="number"
                    step="0.01"
                    value={productData.dimensions.length}
                    onChange={(e) => handleInputChange('dimensions.length', e.target.value)}
                  />
                  <Input
                    placeholder="Largura"
                    type="number"
                    step="0.01"
                    value={productData.dimensions.width}
                    onChange={(e) => handleInputChange('dimensions.width', e.target.value)}
                  />
                  <Input
                    placeholder="Altura"
                    type="number"
                    step="0.01"
                    value={productData.dimensions.height}
                    onChange={(e) => handleInputChange('dimensions.height', e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-6">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="requires_crane"
                    checked={productData.requires_crane}
                    onCheckedChange={(checked) => handleInputChange('requires_crane', checked)}
                  />
                  <Label htmlFor="requires_crane">Requer grua para descarga</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="requires_scale"
                    checked={productData.requires_scale}
                    onCheckedChange={(checked) => handleInputChange('requires_scale', checked)}
                  />
                  <Label htmlFor="requires_scale">Requer báscula</Label>
                </div>
              </div>

              {/* Certifications Section */}
              <div>
                <Label>Certificações</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                  {allCertifications.map(cert => (
                    <div key={cert} className="flex items-center gap-2">
                      <Checkbox
                        id={`cert-${cert}`}
                        checked={productData.certifications.includes(cert)}
                        onCheckedChange={() => handleCertificationChange(cert)}
                      />
                      <Label htmlFor={`cert-${cert}`}>{cert}</Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Visibilidade */}
          <Card>
            <CardHeader>
              <CardTitle>Configurações</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="visibility">Visibilidade</Label>
                <Select value={productData.visibility} onValueChange={(value) => handleInputChange('visibility', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Público (todos podem ver)</SelectItem>
                    <SelectItem value="suppliers_only">Apenas fornecedores</SelectItem>
                    <SelectItem value="factories_only">Apenas fábricas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate(createPageUrl("Dashboard"))}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700">
              {isSubmitting ? (editingProductId ? 'Atualizando...' : 'Criando...') : (editingProductId ? 'Atualizar Produto' : 'Criar Produto')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
