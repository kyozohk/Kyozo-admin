'use client';

import { useEffect, useState } from 'react';
import { ref, listAll, deleteObject, getDownloadURL } from 'firebase/storage';
import { getStorage } from 'firebase/storage';
import { app } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2, Search, Trash2, RefreshCw, Image, FileText, Video, Music, HardDrive } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';

const storage = getStorage(app);

interface Asset {
  name: string;
  fullPath: string;
  url?: string;
  type: 'image' | 'video' | 'audio' | 'document' | 'other';
}

function getAssetType(name: string): Asset['type'] {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) return 'image';
  if (['mp4', 'webm', 'mov', 'avi'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) return 'audio';
  if (['pdf', 'doc', 'docx', 'txt'].includes(ext)) return 'document';
  return 'other';
}

function AssetIcon({ type }: { type: Asset['type'] }) {
  switch (type) {
    case 'image': return <Image className="h-4 w-4" />;
    case 'video': return <Video className="h-4 w-4" />;
    case 'audio': return <Music className="h-4 w-4" />;
    default: return <FileText className="h-4 w-4" />;
  }
}

export function AssetsTab() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const storageRef = ref(storage);
      const result = await listAll(storageRef);
      
      const assetsData: Asset[] = [];
      
      // Get items from root
      for (const item of result.items) {
        try {
          const url = await getDownloadURL(item);
          assetsData.push({
            name: item.name,
            fullPath: item.fullPath,
            url,
            type: getAssetType(item.name),
          });
        } catch (e) {
          assetsData.push({
            name: item.name,
            fullPath: item.fullPath,
            type: getAssetType(item.name),
          });
        }
      }
      
      // Get items from prefixes (folders)
      for (const prefix of result.prefixes) {
        const folderResult = await listAll(prefix);
        for (const item of folderResult.items) {
          try {
            const url = await getDownloadURL(item);
            assetsData.push({
              name: `${prefix.name}/${item.name}`,
              fullPath: item.fullPath,
              url,
              type: getAssetType(item.name),
            });
          } catch (e) {
            assetsData.push({
              name: `${prefix.name}/${item.name}`,
              fullPath: item.fullPath,
              type: getAssetType(item.name),
            });
          }
        }
      }
      
      setAssets(assetsData);
    } catch (error) {
      console.error('Error fetching assets:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch assets',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleDeleteAsset = async (asset: Asset) => {
    setDeleting(asset.fullPath);
    try {
      const assetRef = ref(storage, asset.fullPath);
      await deleteObject(assetRef);
      setAssets(assets.filter(a => a.fullPath !== asset.fullPath));
      toast({
        title: 'Success',
        description: 'Asset deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting asset:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete asset',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const filteredAssets = assets.filter(asset =>
    asset.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const imageCount = assets.filter(a => a.type === 'image').length;
  const videoCount = assets.filter(a => a.type === 'video').length;
  const audioCount = assets.filter(a => a.type === 'audio').length;
  const documentCount = assets.filter(a => a.type === 'document').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Assets</p>
                <p className="text-3xl font-bold text-kyozo-primary">{assets.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <HardDrive className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Images</p>
                <p className="text-3xl font-bold text-green-600">{imageCount}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <Image className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Videos</p>
                <p className="text-3xl font-bold text-purple-600">{videoCount}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Video className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Audio & Docs</p>
                <p className="text-3xl font-bold text-amber-600">{audioCount + documentCount}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                <Music className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-lg border p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">Assets</h2>
          <p className="text-sm text-muted-foreground">
            Manage uploaded files and media
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAssets} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search assets by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredAssets.length === 0 ? (
            <div className="col-span-full text-center py-8 text-muted-foreground">
              No assets found
            </div>
          ) : (
            filteredAssets.map((asset) => (
              <div key={asset.fullPath} className="border rounded-lg p-4 relative group">
                <div className="aspect-square bg-muted rounded-md mb-2 flex items-center justify-center overflow-hidden">
                  {asset.type === 'image' && asset.url ? (
                    <img src={asset.url} alt={asset.name} className="object-cover w-full h-full" />
                  ) : (
                    <AssetIcon type={asset.type} />
                  )}
                </div>
                <p className="text-sm truncate" title={asset.name}>{asset.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{asset.type}</p>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Asset</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete <strong>{asset.name}</strong>? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDeleteAsset(asset)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {deleting === asset.fullPath ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Delete'
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))
          )}
        </div>
      )}

      <div className="mt-4 text-sm text-muted-foreground">
        Total: {filteredAssets.length} assets
      </div>
      </div>
    </div>
  );
}
