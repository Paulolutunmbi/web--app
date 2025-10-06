
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Advertisement } from "@/api/entities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Star, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AdvertisementSection({ isLoading: parentLoading }) {
  const [leftAds, setLeftAds] = useState([]);
  const [centerAd, setCenterAd] = useState(null);
  const [rightAds, setRightAds] = useState([]);
  const [currentLeftIndex, setCurrentLeftIndex] = useState(0);
  const [currentRightIndex, setCurrentRightIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAdvertisements();
  }, []);

  const loadAdvertisements = async () => {
    setError(null);
    try {
      const [left, center, right] = await Promise.all([
        Advertisement.filter({ ad_type: "left_carousel", active: true }, "-priority"),
        Advertisement.filter({ ad_type: "center_featured", active: true }, "-priority", 1),
        Advertisement.filter({ ad_type: "right_carousel", active: true }, "-priority")
      ]);
      setLeftAds(left);
      setCenterAd(center[0] || null);
      setRightAds(right);
    } catch (err) {
      console.error("Erro ao carregar anúncios:", err);
      setError("Não foi possível carregar os anúncios. Isto pode ser um erro temporário ou causado por um bloqueador de anúncios no seu navegador.");
    } finally {
      setIsLoading(false);
    }
  };
  
  // The handleAdClick function has been moved into the AdCard component

  const AdCard = ({ ad, type }) => {
    const isFeatured = type === 'center';
    const heightClass = isFeatured ? "h-full min-h-[424px]" : "h-full";
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Changed from ad.image_urls to ad.ad_images and updated structure to array of objects
    const images = ad.ad_images && ad.ad_images.length > 0 
      ? ad.ad_images 
      : [{ image_url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", product_id: null }];

    useEffect(() => {
      if (images.length > 1) {
        const timer = setInterval(() => {
          setCurrentImageIndex(prev => (prev + 1) % images.length);
        }, 5000);
        return () => clearInterval(timer);
      }
    }, [images.length]);
    
    const nextImage = (e) => {
      e.stopPropagation();
      setCurrentImageIndex(prev => (prev + 1) % images.length);
    };

    const prevImage = (e) => {
      e.stopPropagation();
      setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length);
    };

    // handleAdClick moved inside AdCard
    const handleAdClick = async () => {
        const currentAdImage = images[currentImageIndex];
        if (!currentAdImage) return; // Should not happen with fallback image

        try {
            await Advertisement.update(ad.id, { clicks_count: (ad.clicks_count || 0) + 1 });
            if (currentAdImage.product_id) {
                const productUrl = createPageUrl(`Products?product=${currentAdImage.product_id}`);
                // Use window.location for SPA-friendly navigation to ensure full page refresh if needed
                window.location.href = productUrl;
            }
        } catch (error) {
            console.error("Erro ao registrar clique:", error);
        }
    };
    
    const currentAdData = images[currentImageIndex];
    const canClick = !!currentAdData?.product_id;

    return (
      <Card 
        className={`relative overflow-hidden group hover:shadow-xl transition-all duration-300 ${heightClass} ${isFeatured ? 'border-2 border-yellow-400' : ''} ${canClick ? 'cursor-pointer' : 'cursor-default'}`}
        onClick={handleAdClick}
      >
        <CardContent className="p-0 h-full relative">
          {images.map((imgData, index) => (
              <img
                key={index}
                src={imgData.image_url} // Accessing image_url from the object
                alt={`${ad.title} - imagem ${index + 1}`}
                className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-500 absolute inset-0 ${index === currentImageIndex ? 'opacity-100' : 'opacity-0'}`}
              />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
          
          {isFeatured && (
            <Badge className="absolute top-4 left-4 bg-yellow-500 text-black font-bold px-3 py-1">
              <Star className="w-3 h-3 mr-1 fill-current" />
              DESTAQUE
            </Badge>
          )}

          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <h3 className={`font-bold line-clamp-2 ${isFeatured ? 'text-xl' : 'text-md'}`}>
              {ad.title}
            </h3>
            {isFeatured && ad.description && (
              <p className="text-gray-200 mt-2 mb-4 line-clamp-2 text-sm">{ad.description}</p>
            )}
          </div>

          {images.length > 1 && (
            <>
              <Button onClick={prevImage} size="icon" variant="ghost" className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 text-white hover:bg-black/50 h-8 w-8">
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <Button onClick={nextImage} size="icon" variant="ghost" className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white hover:bg-black/50 h-8 w-8">
                <ChevronRight className="w-5 h-5" />
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    );
  };
  
  const PlaceholderCard = ({ isFeatured }) => (
    <Card className={`flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-gray-300 hover:border-blue-500 transition-colors ${isFeatured ? "min-h-[424px]" : "h-full"}`}>
       <div className={`rounded-full flex items-center justify-center mb-4 ${isFeatured ? "w-16 h-16 bg-blue-100" : "w-12 h-12 bg-gray-100"}`}>
          <Star className={` ${isFeatured ? "w-8 h-8 text-blue-500" : "w-6 h-6 text-gray-400"}`} />
        </div>
        <h3 className={`font-bold mb-2 ${isFeatured ? "text-lg text-blue-800" : "text-md text-gray-800"}`}>
            {isFeatured ? "Destaque Premium" : "Espaço Publicitário"}
        </h3>
      <p className={`mb-4 ${isFeatured ? "text-blue-700" : "text-gray-500"}`}>{isFeatured ? "Máxima visibilidade." : "Anuncie seu produto."}</p>
      <Link to={createPageUrl("Advertise")}>
        <Button variant={isFeatured ? 'default' : 'outline'} className={isFeatured ? 'bg-blue-600' : ''}>
            Anunciar Aqui
        </Button>
      </Link>
    </Card>
  );

  const Carousel = ({ ads, currentIndex, onNext, onPrev }) => {
    if (isLoading || parentLoading) return <Skeleton className="w-full h-[200px] lg:h-full min-h-[424px]" />;
    if (ads.length === 0) return <PlaceholderCard isFeatured={false} />;

    return (
      <div className="relative h-full">
        <AdCard ad={ads[currentIndex]} type="carousel" />
        {ads.length > 1 && (
            <>
                <Button onClick={onPrev} size="icon" variant="ghost" className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 text-white hover:bg-black/50 h-8 w-8">
                    <ChevronLeft className="w-5 h-5" />
                </Button>
                <Button onClick={onNext} size="icon" variant="ghost" className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white hover:bg-black/50 h-8 w-8">
                    <ChevronRight className="w-5 h-5" />
                </Button>
            </>
        )}
      </div>
    );
  };
  
  if (error) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Erro ao Carregar Anúncios</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                    Ofertas e Destaques
                </h2>
                <p className="text-xl text-gray-600">
                    As melhores oportunidades para a sua obra, selecionadas para si.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-1">
                    <Carousel 
                        ads={leftAds} 
                        currentIndex={currentLeftIndex}
                        onNext={() => setCurrentLeftIndex((prevIndex) => (prevIndex + 1) % leftAds.length)}
                        onPrev={() => setCurrentLeftIndex((prevIndex) => (prevIndex - 1 + leftAds.length) % leftAds.length)}
                    />
                </div>
                <div className="md:col-span-2">
                    {isLoading || parentLoading ? <Skeleton className="w-full h-full min-h-[300px] md:min-h-[424px]" /> : (
                      centerAd ? <AdCard ad={centerAd} type="center" /> : <PlaceholderCard isFeatured={true} />
                    )}
                </div>
                <div className="md:col-span-1">
                    <Carousel 
                        ads={rightAds} 
                        currentIndex={currentRightIndex}
                        onNext={() => setCurrentRightIndex((prevIndex) => (prevIndex + 1) % rightAds.length)}
                        onPrev={() => setCurrentRightIndex((prevIndex) => (prevIndex - 1 + rightAds.length) % rightAds.length)}
                    />
                </div>
            </div>
        </div>
    </section>
  );
}
