import Layout from "./Layout.jsx";

import Home from "./Home";

import Products from "./Products";

import Settings from "./Settings";

import Dashboard from "./Dashboard";

import Advertise from "./Advertise";

import Affiliates from "./Affiliates";

import BecomeTransporter from "./BecomeTransporter";

import Register from "./Register";

import PostRegister from "./PostRegister";

import Admin from "./Admin";

import AddProduct from "./AddProduct";

import BecomeSupplier from "./BecomeSupplier";

import Returns from "./Returns";

import Content from "./Content";

import Cart from "./Cart";

import Transporters from "./Transporters";

import Suppliers from "./Suppliers";

import DisputeCenter from "./DisputeCenter";

import ProductDetail from "./ProductDetail";

import ConnectionTest from "./ConnectionTest";

import Checkout from "./Checkout";

import ProductManager from "./ProductManager";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Home: Home,
    
    Products: Products,
    
    Settings: Settings,
    
    Dashboard: Dashboard,
    
    Advertise: Advertise,
    
    Affiliates: Affiliates,
    
    BecomeTransporter: BecomeTransporter,
    
    Register: Register,
    
    PostRegister: PostRegister,
    
    Admin: Admin,
    
    AddProduct: AddProduct,
    
    BecomeSupplier: BecomeSupplier,
    
    Returns: Returns,
    
    Content: Content,
    
    Cart: Cart,
    
    Transporters: Transporters,
    
    Suppliers: Suppliers,
    
    DisputeCenter: DisputeCenter,
    
    ProductDetail: ProductDetail,
    
    ConnectionTest: ConnectionTest,
    
    Checkout: Checkout,
    
    ProductManager: ProductManager,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Home />} />
                
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/Products" element={<Products />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Advertise" element={<Advertise />} />
                
                <Route path="/Affiliates" element={<Affiliates />} />
                
                <Route path="/BecomeTransporter" element={<BecomeTransporter />} />
                
                <Route path="/Register" element={<Register />} />
                
                <Route path="/PostRegister" element={<PostRegister />} />
                
                <Route path="/Admin" element={<Admin />} />
                
                <Route path="/AddProduct" element={<AddProduct />} />
                
                <Route path="/BecomeSupplier" element={<BecomeSupplier />} />
                
                <Route path="/Returns" element={<Returns />} />
                
                <Route path="/Content" element={<Content />} />
                
                <Route path="/Cart" element={<Cart />} />
                
                <Route path="/Transporters" element={<Transporters />} />
                
                <Route path="/Suppliers" element={<Suppliers />} />
                
                <Route path="/DisputeCenter" element={<DisputeCenter />} />
                
                <Route path="/ProductDetail" element={<ProductDetail />} />
                
                <Route path="/ConnectionTest" element={<ConnectionTest />} />
                
                <Route path="/Checkout" element={<Checkout />} />
                
                <Route path="/ProductManager" element={<ProductManager />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}