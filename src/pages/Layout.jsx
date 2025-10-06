
import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/api/entities";
import {
  Package,
  User as UserIcon,
  ShoppingCart,
  Truck,
  Building2,
  MapPin,
  Search,
  Menu,
  X,
  Share2,
  Globe,
  ChevronDown,
  Mic,
  LogOut,
  Zap 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Chatbot from "./components/chatbot/Chatbot";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [language, setLanguage] = useState('pt');
  const [searchTerm, setSearchTerm] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // Scroll to top when location changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Simple cart management
  useEffect(() => {
    const updateCart = () => {
      try {
        const storedCart = JSON.parse(localStorage.getItem('cart') || '[]');
        setCart(storedCart);
      } catch (error) {
        console.error("Error updating cart:", error);
        setCart([]);
      }
    };

    updateCart();
    window.addEventListener('storage', updateCart);
    window.addEventListener('cart-updated', updateCart);
    
    return () => {
      window.removeEventListener('storage', updateCart);
      window.removeEventListener('cart-updated', updateCart);
    };
  }, []);

  // Simple user load - only once, with error handling
  useEffect(() => {
    let mounted = true;
    
    const loadUser = async () => {
      try {
        const user = await User.me();
        if (mounted) {
          setCurrentUser(user);
        }
      } catch (error) {
        if (mounted) {
          setCurrentUser(null);
        }
      }
    };

    loadUser();
    
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    await User.logout();
    setCurrentUser(null);
    localStorage.clear();
    window.location.href = createPageUrl("Home");
  };

  const handleLogin = async () => {
    await User.loginWithRedirect(
      window.location.origin + createPageUrl("Dashboard")
    );
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      window.location.href = `${createPageUrl("Products")}?search=${encodeURIComponent(searchTerm)}`;
    }
  };

  const navigationItems = [
    { title: "Produtos", url: createPageUrl("Products"), icon: Package },
    { title: "Ser Transportador", url: createPageUrl("BecomeTransporter"), icon: Truck },
    { title: "Afiliados", url: createPageUrl("Affiliates"), icon: Share2 },
  ];

  const categories = {
    "cement": { name: "Cimentos, Argamassas & Betões", subcategories: ["Cimento Portland", "Cimento Branco", "Argamassas", "Betão Pronto"] },
    "sand": { name: "Areias, Britas & Agregados", subcategories: ["Areia Fina", "Areia Média", "Brita", "Tout-venant"] },
    "bricks": { name: "Blocos & Tijolos", subcategories: ["Bloco de Betão", "Tijolo Cerâmico", "Tijolo Face à Vista", "Bloco Térmico"] },
    "drywall": { name: "Estruturas Secas", subcategories: ["Placas de Gesso", "Perfis Metálicos", "Massas e Fitas", "Acessórios"] },
    "roofing": { name: "Telhados & Coberturas", subcategories: ["Telha Cerâmica", "Painel Sandwich", "Subtelha", "Rufos e Algerozes"] },
    "insulation": { name: "Isolamentos & Impermeabilização", subcategories: ["Lã de Rocha/Vidro", "Poliestireno (XPS/EPS)", "Telas Asfálticas", "Membranas Líquidas"] },
    "finishes": { name: "Revestimentos & Acabamentos", subcategories: ["Cerâmicos e Azulejos", "Pavimento Flutuante", "Revestimento de Fachada (ETICS/Capoto)", "Pedra Natural"] },
    "wood": { name: "Madeiras & Derivados", subcategories: ["Madeira de Pinho", "Contraplacado", "OSB", "Deck Compósito"] },
    "steel": { name: "Metais & Estruturas", subcategories: ["Varão de Aço", "Malha Electrossoldada", "Perfis Metálicos", "Chapas Metálicas"] },
    "plumbing": { name: "Canalização & Hidráulica", subcategories: ["Tubos PVC/PPR", "Torneiras", "Sifões e Válvulas", "Louça Sanitária"] },
    "electrical": { name: "Eletricidade & Iluminação Técnica", subcategories: ["Cabo Elétrico", "Quadros e Disjuntores", "Tomadas e Interruptores", "Iluminação LED de Obra"] },
    "tools": { name: "Ferramentas & Equipamento", subcategories: ["Ferramentas Manuais", "Ferramentas Elétricas", "Equipamento de Segurança (EPI)", "Andaimes e Escadas"] },
    "paint": { name: "Pinturas & Selantes", subcategories: ["Tintas de Interior/Exterior", "Primários", "Vernizes", "Silicones e Selantes"] },
    "doors": { name: "Portas, Janelas & Caixilharias", subcategories: ["Portas de Interior", "Janelas de PVC/Alumínio", "Portas de Entrada", "Aros e Guarnições"] },
    "bathroom": { name: "Casa de Banho & Cozinha", subcategories: ["Bases de Duche", "Mobiliário de Cozinha", "Bancadas", "Misturadoras"] }
  };

  return (
    <>
      <div className="min-h-screen bg-gray-50 overflow-x-hidden">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2 md:gap-6">
                <Link to={createPageUrl("Home")} className="flex items-center gap-3 flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl flex items-center justify-center overflow-hidden">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="hidden sm:block">
                    <h1 className="text-xl font-bold text-gray-900">Construpreço</h1>
                    <p className="text-xs text-blue-600 font-medium">Materiais de Construção</p>
                  </div>
                </Link>
              </div>

              <div className="flex-1 max-w-lg mx-4">
                <form onSubmit={handleSearch} className="relative w-full">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Pesquisar..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-12 py-2 w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 text-sm"
                  />
                </form>
              </div>

              <div className="flex items-center gap-2">
                <Link to={createPageUrl("Cart")} className="relative">
                  <Button variant="ghost" size="icon" className="relative">
                    <ShoppingCart className="w-5 h-5" />
                    {cart.length > 0 && (
                      <Badge className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">
                        {cart.length}
                      </Badge>
                    )}
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Globe className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setLanguage('pt')}>
                      🇵🇹 Português
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setLanguage('es')}>
                      🇪🇸 Español
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setLanguage('en')}>
                      🇬🇧 English
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {currentUser ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="hidden sm:flex">
                        <UserIcon className="w-5 h-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to={createPageUrl("Dashboard")}>Dashboard</Link>
                      </DropdownMenuItem>

                      {currentUser.roles?.includes('admin') && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link to={createPageUrl("ConnectionTest")} className="flex items-center gap-2">
                              <Zap className="w-4 h-4 text-blue-500" />
                              Testar Conexão
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}

                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleLogout}>
                        Sair
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <>
                    <Button variant="outline" size="sm" onClick={handleLogin} className="hidden sm:inline-flex">
                      <UserIcon className="w-4 h-4 mr-2" />
                      Entrar
                    </Button>
                    <Link to={createPageUrl("Register")} className="hidden sm:inline-flex">
                      <Button size="sm">Registar</Button>
                    </Link>
                  </>
                )}

                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </Button>
              </div>
            </div>

            <nav className="hidden md:flex items-center justify-between py-3 border-t border-gray-100">
              <div className="flex items-center space-x-8">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center gap-2 text-gray-700 hover:text-blue-600 hover:bg-gray-50">
                      <Package className="w-4 h-4" />
                      Produtos por Categoria
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56">
                    {Object.entries(categories).map(([key, category]) => (
                      <DropdownMenuSub key={key}>
                        <DropdownMenuSubTrigger>
                          <Link to={`${createPageUrl("Products")}?category=${key}`} className="w-full flex items-center">
                            {category.name}
                          </Link>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          <DropdownMenuItem asChild>
                            <Link to={`${createPageUrl("Products")}?category=${key}`}>
                              Ver Todos os {category.name}
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {category.subcategories.map((sub) => (
                            <DropdownMenuItem key={sub} asChild>
                              <Link to={`${createPageUrl("Products")}?category=${key}&subcategory=${encodeURIComponent(sub)}`}>
                                {sub}
                              </Link>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                {navigationItems.map((item) => (
                  <Link
                    key={item.title}
                    to={item.url}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${location.pathname === item.url
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50'
                      }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.title}
                  </Link>
                ))}
              </div>
            </nav>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden bg-white border-t border-gray-200">
              <div className="px-4 py-3 space-y-4">
                {currentUser ? (
                  <div>
                    <h3 className="font-semibold">{currentUser.full_name}</h3>
                    <p className="text-sm text-gray-500">{currentUser.email}</p>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <Button asChild size="sm" onClick={() => setMobileMenuOpen(false)}>
                        <Link to={createPageUrl("Dashboard")}>Dashboard</Link>
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleLogout}>Sair</Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => { setMobileMenuOpen(false); handleLogin(); }}>
                      Entrar
                    </Button>
                    <Button asChild variant="outline" size="sm" onClick={() => setMobileMenuOpen(false)}>
                      <Link to={createPageUrl("Register")}>Registar</Link>
                    </Button>
                  </div>
                )}

                <hr className="border-gray-200" />

                {navigationItems.map((item) => (
                  <Link
                    key={item.title}
                    to={item.url}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-50"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.title}
                  </Link>
                ))}

                <Accordion type="single" collapsible>
                  <AccordionItem value="categories">
                    <AccordionTrigger className="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-50 hover:no-underline">
                      <Package className="w-4 h-4" /> Produtos por Categoria
                    </AccordionTrigger>
                    <AccordionContent className="pl-8">
                      {Object.entries(categories).map(([key, category]) => (
                        <Link key={key} to={`${createPageUrl("Products")}?category=${key}`} className="block py-2 text-gray-600 hover:text-blue-600" onClick={() => setMobileMenuOpen(false)}>
                          {category.name}
                        </Link>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1">
          {children}
        </main>

        <footer className="bg-gray-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-lg font-bold">Construpreço</span>
                </div>
                <p className="text-gray-400 text-sm">
                  O marketplace de materiais de construção mais completo de Portugal. Entrega em até 2 horas.
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Para Empresas</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to={createPageUrl("BecomeSupplier")} className="hover:text-white">Ser Fornecedor</Link></li>
                  <li><Link to={createPageUrl("BecomeTransporter")} className="hover:text-white">Ser Transportador</Link></li>
                  <li><Link to={createPageUrl("Affiliates")} className="hover:text-white">Afiliados</Link></li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Suporte</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to={createPageUrl("Content?page=help-center")} className="hover:text-white">Central de Ajuda</Link></li>
                  <li><Link to={createPageUrl("DisputeCenter")} className="hover:text-white">Resolução de Litígios</Link></li>
                  <li><Link to={createPageUrl("Returns")} className="hover:text-white">Devoluções</Link></li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Legal</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><Link to={createPageUrl("Content?page=terms-of-use")} className="hover:text-white">Termos e Condições Gerais</Link></li>
                  <li><Link to={createPageUrl("Content?page=privacy-policy")} className="hover:text-white">Política de Privacidade</Link></li>
                  <li><Link to={createPageUrl("Content?page=returns-policy")} className="hover:text-white">Política de Devoluções</Link></li>
                  <li><a href="https://www.livroreclamacoes.pt" target="_blank" rel="noopener noreferrer" className="hover:text-white font-medium">📋 Livro de Reclamações</a></li>
                </ul>
              </div>
            </div>

            <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
              <p>&copy; 2025 Construpreço. Todos os direitos reservados.</p>
            </div>
          </div>
        </footer>
        <Chatbot />
      </div>
    </>
  );
}
