import React, { useState, useEffect } from 'react';
import { Product, User, Warehouse } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Edit, Package, BarChart3, TrendingUp, Eye, Users } from 'lucide-react';
import { toast } from 'sonner';

export default function ProductManagerPage() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = await User.me();
      const [userProducts, userWarehouses] = await Promise.all([
        Product.filter({ supplier_id: user.id }),
        Warehouse.filter({ supplier_id: user.id })
      ]);
      
      setProducts(userProducts);
      setWarehouses(userWarehouses);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
    setIsLoading(false);
  };

  const handleEditProduct = (product) => {
    setEditingProduct({...product});
  };

  const handleSaveProduct = async () => {
    try {
      await Product.update(editingProduct.id, editingProduct);
      toast.success('Produto atualizado com sucesso!');
      loadData();
      setEditingProduct(null);
    } catch (error) {
      toast.error('Erro ao atualizar produto');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (confirm('Tem certeza que deseja eliminar este produto?')) {
      try {
        await Product.delete(productId);
        toast.success('Produto eliminado');
        loadData();
      } catch (error) {
        toast.error('Erro ao eliminar produto');
      }
    }
  };

  const getWarehouseName = (warehouseId) => {
    const warehouse = warehouses.find(w => w.id === warehouseId);
    return warehouse ? warehouse.name : 'Não especificado';
  };

  if (isLoading) {
    return <div className="p-6">A carregar...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-6">Gestão de Produtos</h1>

        <Tabs defaultValue="products" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="products">Meus Produtos</TabsTrigger>
            <TabsTrigger value="analytics">Estatísticas</TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="grid gap-4 md:gap-6">
              {products.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold">Nenhum produto encontrado</h3>
                    <p className="text-gray-500">Adicione produtos usando a IA no seu painel.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => (
                    <Card key={product.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={product.image_url || 'https://via.placeholder.com/80x80?text=Produto'}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-lg line-clamp-2">{product.name}</CardTitle>
                            <div className="flex flex-wrap gap-1 mt-2">
                              <Badge variant="secondary">{product.category}</Badge>
                              {product.approved ? (
                                <Badge className="bg-green-100 text-green-800">Aprovado</Badge>
                              ) : (
                                <Badge variant="destructive">Pendente</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Preço:</span>
                            <span className="font-semibold">€{product.price_public?.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Stock:</span>
                            <span>{product.stock_quantity || 0} {product.unit}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Armazém:</span>
                            <span className="truncate">{getWarehouseName(product.warehouse_id)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Vendas:</span>
                            <span className="flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              {product.sales_count || 0}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="outline" className="flex-1" onClick={() => setSelectedProduct(product)}>
                                <Eye className="w-4 h-4 mr-1" />
                                Ver
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Detalhes do Produto</DialogTitle>
                              </DialogHeader>
                              {selectedProduct && (
                                <div className="grid gap-4">
                                  <div className="flex gap-4">
                                    <img
                                      src={selectedProduct.image_url || 'https://via.placeholder.com/200x200?text=Produto'}
                                      alt={selectedProduct.name}
                                      className="w-32 h-32 object-cover rounded-lg"
                                    />
                                    <div className="flex-1">
                                      <h3 className="text-xl font-bold">{selectedProduct.name}</h3>
                                      <p className="text-gray-600 mt-2">{selectedProduct.description}</p>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                      <span className="font-medium">Categoria:</span>
                                      <p>{selectedProduct.category}</p>
                                    </div>
                                    <div>
                                      <span className="font-medium">Subcategoria:</span>
                                      <p>{selectedProduct.subcategory || 'Não especificada'}</p>
                                    </div>
                                    <div>
                                      <span className="font-medium">Unidade:</span>
                                      <p>{selectedProduct.unit}</p>
                                    </div>
                                    <div>
                                      <span className="font-medium">Preço:</span>
                                      <p>€{selectedProduct.price_public?.toFixed(2)}</p>
                                    </div>
                                    <div>
                                      <span className="font-medium">Stock:</span>
                                      <p>{selectedProduct.stock_quantity} {selectedProduct.unit}</p>
                                    </div>
                                    <div>
                                      <span className="font-medium">Vendas:</span>
                                      <p>{selectedProduct.sales_count || 0} unidades</p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" className="flex-1" onClick={() => handleEditProduct(product)}>
                                <Edit className="w-4 h-4 mr-1" />
                                Editar
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Editar Produto</DialogTitle>
                              </DialogHeader>
                              {editingProduct && (
                                <div className="space-y-4">
                                  <div>
                                    <Label>Nome do Produto</Label>
                                    <Input
                                      value={editingProduct.name}
                                      onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                                    />
                                  </div>
                                  <div>
                                    <Label>Descrição</Label>
                                    <Textarea
                                      value={editingProduct.description}
                                      onChange={(e) => setEditingProduct({...editingProduct, description: e.target.value})}
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label>Preço (€)</Label>
                                      <Input
                                        type="number"
                                        step="0.01"
                                        value={editingProduct.price_public}
                                        onChange={(e) => setEditingProduct({...editingProduct, price_public: parseFloat(e.target.value)})}
                                      />
                                    </div>
                                    <div>
                                      <Label>Stock</Label>
                                      <Input
                                        type="number"
                                        value={editingProduct.stock_quantity}
                                        onChange={(e) => setEditingProduct({...editingProduct, stock_quantity: parseInt(e.target.value)})}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label>Armazém</Label>
                                    <Select
                                      value={editingProduct.warehouse_id}
                                      onValueChange={(value) => setEditingProduct({...editingProduct, warehouse_id: value})}
                                    >
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {warehouses.map((warehouse) => (
                                          <SelectItem key={warehouse.id} value={warehouse.id}>
                                            {warehouse.name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="flex gap-2">
                                    <Button onClick={handleSaveProduct} className="flex-1">
                                      Guardar
                                    </Button>
                                    <Button 
                                      variant="destructive" 
                                      onClick={() => handleDeleteProduct(editingProduct.id)}
                                      className="flex-1"
                                    >
                                      Eliminar
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total de Produtos</CardTitle>
                  <Package className="w-4 h-4 text-gray-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{products.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Produtos Aprovados</CardTitle>
                  <BarChart3 className="w-4 h-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {products.filter(p => p.approved).length}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total de Vendas</CardTitle>
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {products.reduce((sum, p) => sum + (p.sales_count || 0), 0)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Produtos por Categoria</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Object.entries(
                    products.reduce((acc, product) => {
                      acc[product.category] = (acc[product.category] || 0) + 1;
                      return acc;
                    }, {})
                  ).map(([category, count]) => (
                    <div key={category} className="flex justify-between items-center">
                      <span className="capitalize">{category}</span>
                      <Badge variant="secondary">{count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}