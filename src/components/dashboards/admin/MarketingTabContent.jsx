import React, { useState, useEffect } from 'react';
import { InvokeLLM, UploadFile } from "@/api/integrations";
import { MarketingLeadList } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, Plus, Save, Trash2, Bot, Upload, Download, FileJson, FileSpreadsheet, Sparkles, Search, Filter, Edit } from 'lucide-react';

// Função auxiliar para garantir que um valor é um array iterável
const ensureArray = (value) => (Array.isArray(value) ? value : []);

export default function MarketingTabContent({ adminUser }) {
  const [lists, setLists] = useState([]);
  const [selectedList, setSelectedList] = useState(null);
  const [currentLeads, setCurrentLeads] = useState([]);
  const [listName, setListName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [editingRowIndex, setEditingRowIndex] = useState(null);
  const [editingRowData, setEditingRowData] = useState(null);
  const [aiQuery, setAiQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadLists();
  }, []);

  const loadLists = async () => {
    setIsLoading(true);
    try {
      const fetchedLists = await MarketingLeadList.list('-created_date');
      setLists(ensureArray(fetchedLists));
    } catch (error) {
      console.error("Erro ao carregar listas:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectChange = (listId) => {
    if (!listId || listId === 'new') {
      setSelectedList(null);
      setCurrentLeads([]);
      setListName("");
      return;
    }
    
    const list = lists.find(l => l.id === listId);
    if (list) {
      setSelectedList(list);
      setCurrentLeads(ensureArray(list.leads));
      setListName(list.list_name);
    }
  };

  const handleSaveList = async () => {
    if (!listName.trim()) {
      alert("Por favor, insira um nome para a lista.");
      return;
    }

    if (currentLeads.length === 0) {
      alert("Não há empresas para guardar.");
      return;
    }

    setIsLoading(true);
    try {
      const listData = {
        list_name: listName,
        category: "geral",
        location: "Portugal",
        description: `Lista com ${currentLeads.length} empresas`,
        leads: currentLeads,
        total_leads: currentLeads.length,
        created_by: adminUser.id,
        last_updated: new Date().toISOString()
      };

      if (selectedList) {
        await MarketingLeadList.update(selectedList.id, listData);
      } else {
        const newList = await MarketingLeadList.create(listData);
        setSelectedList(newList);
      }

      alert(`✅ Lista "${listName}" guardada com sucesso!`);
      await loadLists();
    } catch (error) {
      console.error("Erro ao guardar lista:", error);
      alert("❌ Erro ao guardar lista. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunDataHunter = async () => {
    if (!aiQuery.trim()) {
      alert("Por favor, descreva que tipo de empresas pretende encontrar.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await InvokeLLM({
        prompt: `Comando: "${aiQuery}". Como Business Data Hunter, procura empresas reais online. Devolve os resultados em JSON com o formato: {"leads": [{"company_name": "...", "cae": "...", "nif": "...", "email": "...", "phone": "...", "website": "...", "address": "...", "location": "...", "type": "..."}]}`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            leads: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  company_name: { type: "string" },
                  cae: { type: "string" },
                  nif: { type: "string" },
                  email: { type: "string" },
                  phone: { type: "string" },
                  website: { type: "string" },
                  address: { type: "string" },
                  location: { type: "string" },
                  type: { type: "string" }
                }
              }
            }
          }
        }
      });
      
      const newLeads = ensureArray(response?.leads);
      if (newLeads.length > 0) {
          const existingIdentifiers = new Set(currentLeads.map(lead => lead.company_name?.toLowerCase().trim()).filter(Boolean));
          const uniqueNewLeads = newLeads.filter(lead => !existingIdentifiers.has(lead.company_name?.toLowerCase().trim()));
          
          setCurrentLeads(prev => [...ensureArray(prev), ...uniqueNewLeads]);
          alert(`✅ Pesquisa concluída!\n\n${uniqueNewLeads.length} novas empresas adicionadas à lista atual.\n${newLeads.length - uniqueNewLeads.length} duplicados ignorados.`);
      } else {
          alert("Nenhuma empresa encontrada com esses critérios.");
      }

    } catch (error) {
      console.error("Erro na pesquisa da IA:", error);
      alert("❌ Ocorreu um erro ao comunicar com o assistente.");
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleExcelUpload = async (file) => {
    if (!file) return;
    
    setIsLoading(true);
    try {
      const { file_url } = await UploadFile({ file });
      
      const response = await InvokeLLM({
        prompt: `Analisa este ficheiro CSV/Excel: ${file_url}. Extrai TODOS os dados de empresas e devolve em JSON no formato {"leads": [...]}. Mapeia colunas como 'Company Name' para 'company_name', 'Domain' para 'website', 'Industry' para 'type', 'Location' para 'location', etc.`,
        response_json_schema: {
          type: "object",
          properties: {
            leads: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  company_name: { type: "string" },
                  cae: { type: "string" },
                  nif: { type: "string" },
                  email: { type: "string" },
                  phone: { type: "string" },
                  website: { type: "string" },
                  address: { type: "string" },
                  location: { type: "string" },
                  type: { type: "string" },
                }
              }
            }
          }
        }
      });

      if (response && response.leads) {
        const newLeads = ensureArray(response.leads);
        const existingLeads = ensureArray(currentLeads);
        
        const existingIdentifiers = new Set();
        existingLeads.forEach(lead => {
          if (lead.company_name) existingIdentifiers.add(lead.company_name.toLowerCase().trim());
          if (lead.nif) existingIdentifiers.add(lead.nif.trim());
        });

        const uniqueNewLeads = newLeads.filter(newLead => {
          const name = newLead.company_name?.toLowerCase().trim();
          const nif = newLead.nif?.trim();
          
          if (name && existingIdentifiers.has(name)) return false;
          if (nif && existingIdentifiers.has(nif)) return false;
          
          if (name) existingIdentifiers.add(name);
          if (nif) existingIdentifiers.add(nif);
          
          return true;
        });

        setCurrentLeads(prev => [...ensureArray(prev), ...uniqueNewLeads]);
        alert(`✅ Ficheiro processado!\n\nTotal de empresas no ficheiro: ${newLeads.length}\nEmpresas novas adicionadas: ${uniqueNewLeads.length}\nDuplicados ignorados: ${newLeads.length - uniqueNewLeads.length}`);
      
      } else {
        alert("❌ Não foi possível processar o ficheiro. Verifique o formato.");
      }
    } catch (error) {
      console.error("Erro ao processar ficheiro:", error);
      alert("❌ Erro ao processar ficheiro. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const startEditing = (index) => {
    setEditingRowIndex(index);
    setEditingRowData({ ...currentLeads[index] });
  };

  const handleEditChange = (e, field) => {
    setEditingRowData({ ...editingRowData, [field]: e.target.value });
  };

  const saveEditing = (index) => {
    const updatedLeads = [...currentLeads];
    updatedLeads[index] = editingRowData;
    setCurrentLeads(updatedLeads);
    setEditingRowIndex(null);
    setEditingRowData(null);
  };

  const addNewRow = () => {
    const newRow = { company_name: '', type: '', location: '', email: '', phone: '', website: '' };
    setCurrentLeads([newRow, ...currentLeads]);
    startEditing(0);
  };

  const deleteRow = (indexToDelete) => {
    setCurrentLeads(currentLeads.filter((_, index) => index !== indexToDelete));
  };
  
  const convertToCsv = (data) => {
    const header = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).join(','));
    return [header, ...rows].join('\n');
  };

  const exportToCSV = () => {
    if (currentLeads.length === 0) return;
    const csvData = convertToCsv(currentLeads);
    const blob = new Blob([`\uFEFF${csvData}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${listName || 'leads'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJSON = () => {
    if (currentLeads.length === 0) return;
    const jsonData = JSON.stringify(currentLeads, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${listName || 'leads'}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLeads = ensureArray(currentLeads).filter(lead => 
    Object.values(lead).some(value => 
      String(value).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="w-6 h-6 text-purple-500" />Painel de Prospecção e Marketing</CardTitle>
          <CardDescription>Crie, gira e exporte listas de potenciais clientes. Use a IA para encontrar novas empresas ou carregue os seus próprios ficheiros.</CardDescription>
        </CardHeader>
        <CardContent className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Label htmlFor="list-selector">Selecione uma Lista ou Crie uma Nova</Label>
            <div className="flex gap-2">
              <Select onValueChange={handleSelectChange} value={selectedList?.id || 'new'}>
                <SelectTrigger id="list-selector">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">-- Criar Nova Lista --</SelectItem>
                  {lists.map(list => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.list_name} ({list.total_leads} leads)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input 
                placeholder="Nome da nova lista..."
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                disabled={!!selectedList}
              />
              <Button onClick={handleSaveList} disabled={isLoading || currentLeads.length === 0}>
                <Save className="w-4 h-4 mr-2" />
                {isLoading ? "A guardar..." : "Guardar Lista"}
              </Button>
            </div>
          </div>
          <div>
            <Label>Ações de Exportação</Label>
            <div className="flex gap-2 mt-2">
              <Button variant="outline" onClick={exportToCSV} disabled={currentLeads.length === 0}><FileSpreadsheet className="w-4 h-4 mr-2" />CSV</Button>
              <Button variant="outline" onClick={exportToJSON} disabled={currentLeads.length === 0}><FileJson className="w-4 h-4 mr-2" />JSON</Button>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bot className="w-5 h-5"/>Assistente de IA - Business Hunter</CardTitle>
            <CardDescription>Peça à IA para encontrar empresas. Ex: "empresas de construção civil em Lisboa"</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input 
                placeholder="O que pretende encontrar?"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
              />
              <Button onClick={handleRunDataHunter} disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin"/> : <Search className="w-4 h-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Upload className="w-5 h-5"/>Carregar Ficheiro de Leads</CardTitle>
            <CardDescription>Carregue um ficheiro CSV ou Excel. As novas empresas serão adicionadas à lista selecionada, ignorando duplicados.</CardDescription>
          </CardHeader>
          <CardContent>
            <Input 
              type="file" 
              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
              onChange={(e) => handleExcelUpload(e.target.files[0])}
              disabled={isLoading}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empresas na Lista: {listName || "Nova Lista"}</CardTitle>
          <CardDescription>Total de {filteredLeads.length} empresas. Pode editar diretamente na tabela.</CardDescription>
          <div className="flex gap-2 pt-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input 
                placeholder="Pesquisar em todas as colunas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={addNewRow}><Plus className="w-4 h-4 mr-2" />Adicionar Empresa</Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Localização</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLeads.map((lead, index) => (
                <TableRow key={index}>
                  {Object.keys(lead).filter(key => ['company_name', 'type', 'location', 'email', 'phone', 'website'].includes(key)).map(field => (
                    <TableCell key={field}>
                      {editingRowIndex === index ? (
                        <Input 
                          value={editingRowData[field] || ''}
                          onChange={(e) => handleEditChange(e, field)}
                        />
                      ) : (
                        lead[field]
                      )}
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex gap-1">
                      {editingRowIndex === index ? (
                        <Button size="icon" onClick={() => saveEditing(index)}><Save className="w-4 h-4"/></Button>
                      ) : (
                        <Button size="icon" variant="ghost" onClick={() => startEditing(index)}><Edit className="w-4 h-4"/></Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => deleteRow(index)}><Trash2 className="w-4 h-4"/></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredLeads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">Nenhuma empresa para mostrar. Comece por pesquisar ou carregar um ficheiro.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}