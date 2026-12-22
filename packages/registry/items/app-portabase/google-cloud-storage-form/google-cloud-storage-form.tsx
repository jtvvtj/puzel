import { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@reg/shadcn/form/form";
import { Input } from "@reg/shadcn/input/input";
import { Separator } from "@reg/shadcn/separator/separator";
import { Textarea } from "@reg/shadcn/textarea/textarea";

type StorageGoogleCloudStorageFormProps = {
  form: UseFormReturn<any, any, any>;
};

export const StorageGoogleCloudStorageForm = ({
  form,
}: StorageGoogleCloudStorageFormProps) => {
  return (
    <>
      <Separator className="my-1" />
      <FormField
        control={form.control}
        name="config.projectId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Project ID *</FormLabel>
            <FormControl>
              <Input {...field} value={field.value ?? ""} placeholder="e.g. my-gcp-project" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="config.bucketName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Bucket name *</FormLabel>
            <FormControl>
              <Input {...field} value={field.value ?? ""} placeholder="e.g. backups-prod" />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="config.clientEmail"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Client email *</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                placeholder="e.g. service-account@my-gcp-project.iam.gserviceaccount.com"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
        <FormField
            control={form.control}
            name="config.apiEndpoint"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>Endpoint URL</FormLabel>
                    <FormControl>
                        <Input
                            {...field}
                            value={field.value ?? ""}
                            placeholder="e.g. http://localhost:4443"
                        />
                    </FormControl>
                    <FormMessage />
                </FormItem>
            )}
        />
      <FormField
        control={form.control}
        name="config.privateKey"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Private key *</FormLabel>
            <FormControl>
              <Textarea
                {...field}
                value={field.value ?? ""}
                rows={5}
                placeholder={"-----BEGIN " + "PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
};
