import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProductFilters({ onFilterChange, initialFilters }) {
  const [internalFilters, setInternalFilters] = useState(initialFilters);
  const [searchTerm, setSearchTerm] = useState(initialFilters.searchTerm || "");

  useEffect(() => {
    setInternalFilters(initialFilters);
    setSearchTerm(initialFilters.searchTerm || "");
  }, [initialFilters]);

  const handleValueChange = (key, value) => {
    const newFilters = { ...internalFilters, [key]: value };
    setInternalFilters(newFilters);
    onFilterChange(newFilters);
  };
  
  const handleCheckboxChange = (key, value) => {
    const current = internalFilters[key] || [];
    const newValues = current.includes(value)
      ? current.filter(item => item !== value)
      : [...current, value];
    handleValueChange(key, newValues);
  };
  
  const handleSearchTermChange = (e) => {
    setSearchTerm(e.target.value);
  };
  
  // Apply search term filter on blur or enter to avoid excessive updates
  const applySearch = () => {
    handleValueChange('searchTerm', searchTerm);
  };

  const handleResetFilters = () => {
    const resetState = {
      searchTerm: "",
      category: "all",
      subcategory: "",
      sortBy: "name",
      certifications: [],
      cementType: "",
      sandType: "",
      granulometry: "",
      brickType: "",
      steelType: "",
    };
    setInternalFilters(resetState);
    setSearchTerm("");
    onFilterChange(resetState);
  };

  const certifications = ["CE", "ISO 9001", "AENOR", "CERTIF"];

  // Categorias sincronizadas com o layout - exatamente as mesmas
  const categories = [
    { value: "all", label: "Todas as Categorias" },
    { value: "cement", label: "Cimentos, Argamassas & Betões" },
    { value: "sand", label: "Areias, Britas & Agregados" },
    { value: "bricks", label: "Blocos & Tijolos" },
    { value: "drywall", label: "Estruturas Secas" },
    { value: "roofing", label: "Telhados & Coberturas" },
    { value: "insulation", label: "Isolamentos & Impermeabilização" },
    { value: "finishes", label: "Revestimentos & Acabamentos" },
    { value: "wood", label: "Madeiras & Derivados" },
    { value: "steel", label: "Metais & Estruturas" },
    { value: "plumbing", label: "Canalização & Hidráulica" },
    { value: "electrical", label: "Eletricidade & Iluminação Técnica" },
    { value: "tools", label: "Ferramentas & Equipamento" },
    { value: "paint", label: "Pinturas & Selantes" },
    { value: "doors", label: "Portas, Janelas & Caixilharias" },
    { value: "bathroom", label: "Casa de Banho & Cozinha" }
  ];

  return (
    <Card className="sticky top-24 shadow-md">
        <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5" />
                Filtros de Pesquisa
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="relative">
                <Input
                    placeholder="Pesquisar por nome..."
                    value={searchTerm}
                    onChange={handleSearchTermChange}
                    onBlur={applySearch}
                    onKeyPress={(e) => e.key === 'Enter' && applySearch()}
                    className="pr-10"
                />
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            </div>

            <div>
                <Label>Ordenar por</Label>
                <Select value={internalFilters.sortBy} onValueChange={(value) => handleValueChange('sortBy', value)}>
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="name">Nome (A-Z)</SelectItem>
                        <SelectItem value="price_low">Preço (Baixo-Alto)</SelectItem>
                        <SelectItem value="price_high">Preço (Alto-Baixo)</SelectItem>
                        <SelectItem value="popularity">Popularidade</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <Accordion type="multiple" className="w-full" defaultValue={["category", "specific"]}>
                <AccordionItem value="category">
                    <AccordionTrigger>Categoria Principal</AccordionTrigger>
                    <AccordionContent>
                        <Select value={internalFilters.category} onValueChange={(value) => handleValueChange('category', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                                {categories.map(cat => (
                                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="certifications">
                    <AccordionTrigger>Certificações</AccordionTrigger>
                    <AccordionContent className="space-y-2">
                        {certifications.map(cert => (
                            <div key={cert} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`cert-${cert}`}
                                    checked={(internalFilters.certifications || []).includes(cert)}
                                    onCheckedChange={() => handleCheckboxChange('certifications', cert)}
                                />
                                <Label htmlFor={`cert-${cert}`} className="font-normal cursor-pointer">{cert}</Label>
                            </div>
                        ))}
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="specific">
                    <AccordionTrigger>Filtros Específicos</AccordionTrigger>
                    <AccordionContent className="space-y-4">
                        {internalFilters.category === "cement" && (
                            <div>
                                <Label>Tipo de Cimento</Label>
                                <Select value={internalFilters.cementType} onValueChange={(value) => handleValueChange('cementType', value || "")}>
                                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos</SelectItem>
                                        <SelectItem value="32.5N">32.5N</SelectItem>
                                        <SelectItem value="42.5N">42.5N</SelectItem>
                                        <SelectItem value="32.5R">32.5R</SelectItem>
                                        <SelectItem value="42.5R">42.5R</SelectItem>
                                        <SelectItem value="52.5N">52.5N</SelectItem>
                                        <SelectItem value="cimento_branco">Cimento Branco</SelectItem>
                                        <SelectItem value="cimento_cola">Cimento Cola</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        {internalFilters.category === "sand" && (
                            <>
                                <div>
                                    <Label>Tipo de Areia</Label>
                                     <Select value={internalFilters.sandType} onValueChange={(value) => handleValueChange('sandType', value || "")}>
                                        <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todos</SelectItem>
                                            <SelectItem value="de_rio">Areia de Rio</SelectItem>
                                            <SelectItem value="de_pedreira">Areia de Pedreira</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Granulometria</Label>
                                    <Select value={internalFilters.granulometry} onValueChange={(value) => handleValueChange('granulometry', value || "")}>
                                        <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Todas</SelectItem>
                                            <SelectItem value="fina">Fina</SelectItem>
                                            <SelectItem value="media">Média</SelectItem>
                                            <SelectItem value="grossa">Grossa</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}
                         {internalFilters.category === "bricks" && (
                             <div>
                                <Label>Tipo de Tijolo/Bloco</Label>
                                <Select value={internalFilters.brickType} onValueChange={(value) => handleValueChange('brickType', value || "")}>
                                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos</SelectItem>
                                        <SelectItem value="maciço">Maciço</SelectItem>
                                        <SelectItem value="ceramico_furado">Cerâmico Furado</SelectItem>
                                        <SelectItem value="bloco_betão">Bloco de Betão</SelectItem>
                                        <SelectItem value="tijolo_refratário">Tijolo Refratário</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                         )}
                         {internalFilters.category === "steel" && (
                             <div>
                                <Label>Tipo de Aço</Label>
                                <Select value={internalFilters.steelType} onValueChange={(value) => handleValueChange('steelType', value || "")}>
                                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todos</SelectItem>
                                        <SelectItem value="varão">Varão</SelectItem>
                                        <SelectItem value="malha_electrossoldada">Malha Electrossoldada</SelectItem>
                                        <SelectItem value="perfil">Perfil</SelectItem>
                                        <SelectItem value="chapa">Chapa</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                         )}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            
            <div className="flex gap-2 pt-4 border-t">
                <Button onClick={handleResetFilters} variant="outline" className="w-full">
                    <X className="w-4 h-4 mr-2" />
                    Limpar Filtros
                </Button>
            </div>
        </CardContent>
    </Card>
  );
}