import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2, Palette, Layers, Ruler, Scissors } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

// Default design options
const defaultFabricTypes = [
  'Cotton', 'Silk', 'Linen', 'Polyester', 'Blend', 'Wool', 'Khadi', 'Handloom'
];

const defaultPatterns = [
  'Solid', 'Stripes', 'Checks', 'Floral', 'Geometric', 'Traditional', 
  'Paisley', 'Abstract', 'Embroidered', 'Printed'
];

const defaultColors = [
  'Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'Maroon', 'Navy', 
  'Orange', 'Pink', 'Purple', 'Brown', 'Grey', 'Beige', 'Cream', 'Gold'
];

const defaultSizes = [
  'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL',
  '30', '32', '34', '36', '38', '40', '42', '44', '46'
];

interface DesignOptions {
  fabricTypes: string[];
  patterns: string[];
  colors: string[];
  sizes: string[];
}

const AdminDesigns = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('fabric');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [editItem, setEditItem] = useState<{ index: number; value: string } | null>(null);

  // Local state for design options (would typically come from API)
  const [fabricTypes, setFabricTypes] = useState<string[]>(defaultFabricTypes);
  const [patterns, setPatterns] = useState<string[]>(defaultPatterns);
  const [colors, setColors] = useState<string[]>(defaultColors);
  const [sizes, setSizes] = useState<string[]>(defaultSizes);

  const getCurrentOptions = () => {
    switch (activeTab) {
      case 'fabric': return { data: fabricTypes, setData: setFabricTypes };
      case 'patterns': return { data: patterns, setData: setPatterns };
      case 'colors': return { data: colors, setData: setColors };
      case 'sizes': return { data: sizes, setData: setSizes };
      default: return { data: [], setData: () => {} };
    }
  };

  const handleAddItem = () => {
    if (!newItem.trim()) {
      toast.error('Please enter a value');
      return;
    }
    
    const { data, setData } = getCurrentOptions();
    if (data.includes(newItem.trim())) {
      toast.error('This item already exists');
      return;
    }

    setData([...data, newItem.trim()]);
    toast.success(`${newItem.trim()} added successfully`);
    setNewItem('');
    setIsDialogOpen(false);
  };

  const handleDeleteItem = (index: number) => {
    const { data, setData } = getCurrentOptions();
    const itemToDelete = data[index];
    setData(data.filter((_, i) => i !== index));
    toast.success(`${itemToDelete} removed`);
  };

  const handleEditItem = () => {
    if (!editItem || !editItem.value.trim()) {
      toast.error('Please enter a value');
      return;
    }

    const { data, setData } = getCurrentOptions();
    const newData = [...data];
    newData[editItem.index] = editItem.value.trim();
    setData(newData);
    toast.success('Item updated successfully');
    setEditItem(null);
  };

  const getTabIcon = (tab: string) => {
    switch (tab) {
      case 'fabric': return <Scissors className="h-4 w-4" />;
      case 'patterns': return <Layers className="h-4 w-4" />;
      case 'colors': return <Palette className="h-4 w-4" />;
      case 'sizes': return <Ruler className="h-4 w-4" />;
      default: return null;
    }
  };

  const getTabLabel = (tab: string) => {
    switch (tab) {
      case 'fabric': return 'Fabric Types';
      case 'patterns': return 'Patterns';
      case 'colors': return 'Colors';
      case 'sizes': return 'Sizes';
      default: return tab;
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Design Management</h1>
            <p className="text-muted-foreground">
              Manage fabric types, patterns, colors, and sizes for product customization
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="fabric" className="flex items-center gap-2">
              <Scissors className="h-4 w-4" />
              Fabric Types
            </TabsTrigger>
            <TabsTrigger value="patterns" className="flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Patterns
            </TabsTrigger>
            <TabsTrigger value="colors" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Colors
            </TabsTrigger>
            <TabsTrigger value="sizes" className="flex items-center gap-2">
              <Ruler className="h-4 w-4" />
              Sizes
            </TabsTrigger>
          </TabsList>

          {['fabric', 'patterns', 'colors', 'sizes'].map((tab) => (
            <TabsContent key={tab} value={tab} className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {getTabIcon(tab)}
                      {getTabLabel(tab)}
                    </CardTitle>
                    <CardDescription>
                      {getCurrentOptions().data.length} options available
                    </CardDescription>
                  </div>
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add {getTabLabel(tab).replace('Types', '')}
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New {getTabLabel(tab).replace('Types', '')}</DialogTitle>
                        <DialogDescription>
                          Enter a new {getTabLabel(tab).toLowerCase()} option
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="new-item">Name</Label>
                          <Input
                            id="new-item"
                            placeholder={`Enter ${getTabLabel(tab).toLowerCase()}`}
                            value={newItem}
                            onChange={(e) => setNewItem(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button onClick={handleAddItem}>Add</Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {getCurrentOptions().data.map((item, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="px-3 py-1.5 text-sm flex items-center gap-2"
                      >
                        {item}
                        <div className="flex items-center gap-1 ml-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 p-0 hover:bg-transparent"
                            onClick={() => setEditItem({ index, value: item })}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-4 w-4 p-0 hover:bg-transparent text-destructive"
                            onClick={() => handleDeleteItem(index)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit {getTabLabel(activeTab).replace('Types', '')}</DialogTitle>
              <DialogDescription>
                Update the {getTabLabel(activeTab).toLowerCase()} option
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-item">Name</Label>
                <Input
                  id="edit-item"
                  value={editItem?.value || ''}
                  onChange={(e) => setEditItem({ index: editItem!.index, value: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && handleEditItem()}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditItem(null)}>
                  Cancel
                </Button>
                <Button onClick={handleEditItem}>Save Changes</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminDesigns;

