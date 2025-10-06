
import React, { useState, useEffect, useCallback } from 'react';
import { Product, StockItem } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from "@/components/ui/label"; // Added this import
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PlusCircle, Search, Trash2, Edit, Save, Check, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"


export default function StockManager({ warehouseId }) {
  const [stockItems, setStockItems] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newStockItem, setNewStockItem] = useState({ product_id: '', quantity: 1, price: 0 });
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingValues, setEditingValues] = useState({ quantity: 0, price: 0 });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [items, products] = await Promise.all([
        StockItem.filter({ warehouse_id: warehouseId }),
        Product.list()
      ]);

      const enrichedItems = items.map(item => ({
        ...item,
        product: products.find(p => p.id === item.product_id)
      })).filter(item => item.product); // Filtra itens cujo produto ainda existe

      setStockItems(enrichedItems);
      setAllProducts(products);

    } catch (error) {
      console.error("Erro ao carregar stock:", error);
    } finally {
      setIsLoading(false);
    }
  }, [warehouseId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddProductToStock = async () => {
    if (!newStockItem.product_id || newStockItem.price <= 0) {
      alert("Selecione um produto e defina um preço válido.");
      return;
    }
    
    const existing = stockItems.find(item => item.product_id === newStockItem.product_id);
    if(existing) {
        alert("Este produto já existe no stock deste armazém. Edite o item existente.");
        return;
    }

    try {
      await StockItem.create({
        ...newStockItem,
        warehouse_id: warehouseId
      });
      setNewStockItem({ product_id: '', quantity: 1, price: 0 });
      setIsAdding(false);
      fetchData();
    } catch (error) {
      console.error("Erro ao adicionar produto ao stock:", error);
    }
  };
  
  const handleUpdateStockItem = async (itemId) => {
    try {
        await StockItem.update(itemId, editingValues);
        setEditingItemId(null);
        fetchData();
    } catch(error) {
        console.error("Erro ao atualizar stock:", error);
    }
  }
  
  const handleStartEditing = (item) => {
    setEditingItemId(item.id);
    setEditingValues({ quantity: item.quantity, price: item.price });
  }

  const handleDeleteStockItem = async (itemId) => {
    if (window.confirm("Tem a certeza que quer remover este produto do stock deste armazém?")) {
        try {
            await StockItem.delete(itemId);
            fetchData();
        } catch(error) {
            console.error("Erro ao remover item:", error);
        }
    }
  };
  
  const filteredProducts = allProducts.filter(p => 
    !stockItems.some(si => si.product_id === p.id) &&
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Produtos no Armazém</h3>
        {!isAdding && (
          <Button size="sm" onClick={() => setIsAdding(true)}>
            <PlusCircle className="w-4 h-4 mr-2" />
            Adicionar Produto ao Stock
          </Button>
        )}
      </div>

      {isAdding && (
        <Card className="bg-gray-50">
          <CardHeader>
            <CardTitle>Adicionar Novo Produto ao Stock</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Pesquisar produto no catálogo</Label>
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-gray-500" />
                <Input
                  placeholder="Pesquisar por nome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            
            <select
              className="w-full p-2 border rounded-md"
              value={newStockItem.product_id}
              onChange={(e) => setNewStockItem(prev => ({ ...prev, product_id: e.target.value }))}
            >
              <option value="">Selecione um produto</option>
              {filteredProducts.map(product => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Preço de Venda (€)</Label>
                <Input
                  type="number"
                  placeholder="Preço"
                  value={newStockItem.price}
                  onChange={(e) => setNewStockItem(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label>Quantidade Inicial</Label>
                <Input
                  type="number"
                  placeholder="Quantidade"
                  value={newStockItem.quantity}
                  onChange={(e) => setNewStockItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
          </CardContent>
          <div className="p-4 border-t flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsAdding(false)}>Cancelar</Button>
            <Button onClick={handleAddProductToStock}>Adicionar ao Stock</Button>
          </div>
        </Card>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Produto</TableHead>
            <TableHead className="text-right">Preço (€)</TableHead>
            <TableHead className="text-right">Stock</TableHead>
            <TableHead className="text-center">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stockItems.map(item => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.product?.name || 'Produto não encontrado'}</TableCell>
              <TableCell className="text-right">
                {editingItemId === item.id ? (
                  <Input 
                    type="number"
                    value={editingValues.price}
                    onChange={(e) => setEditingValues(prev => ({...prev, price: parseFloat(e.target.value) || 0}))}
                    className="w-24 text-right"
                  />
                ) : (
                  `€${item.price.toFixed(2)}`
                )}
              </TableCell>
              <TableCell className="text-right">
                 {editingItemId === item.id ? (
                  <Input 
                    type="number"
                    value={editingValues.quantity}
                    onChange={(e) => setEditingValues(prev => ({...prev, quantity: parseInt(e.target.value) || 0}))}
                    className="w-24 text-right"
                  />
                ) : (
                  item.quantity
                )}
              </TableCell>
              <TableCell className="text-center">
                {editingItemId === item.id ? (
                  <div className="flex justify-center gap-2">
                    <Button size="icon" variant="ghost" onClick={() => handleUpdateStockItem(item.id)}>
                      <Check className="w-4 h-4 text-green-600" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setEditingItemId(null)}>
                      <X className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex justify-center gap-2">
                    <Button size="icon" variant="ghost" onClick={() => handleStartEditing(item)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDeleteStockItem(item.id)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
