import type { Schema, Struct } from '@strapi/strapi';

export interface BlocksDesignLane extends Struct.ComponentSchema {
  collectionName: 'components_blocks_design_lanes';
  info: {
    description: 'A titled row of hand-picked designs. Add as many as you like.';
    displayName: 'Design lane';
    icon: 'apps';
  };
  attributes: {
    designs: Schema.Attribute.Relation<'oneToMany', 'api::design.design'>;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface BlocksFeatureGrid extends Struct.ComponentSchema {
  collectionName: 'components_blocks_feature_grid';
  info: {
    displayName: 'Feature grid';
    icon: 'apps';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'blocks.feature-item', true> &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface BlocksFeatureItem extends Struct.ComponentSchema {
  collectionName: 'components_blocks_feature_item';
  info: {
    displayName: 'Feature item';
    icon: 'star';
  };
  attributes: {
    icon: Schema.Attribute.Enumeration<
      [
        'material',
        'clock',
        'layers',
        'support',
        'ruler',
        'weight',
        'printer',
        'tool',
        'check',
        'star',
      ]
    >;
    text: Schema.Attribute.Text;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface BlocksGallery extends Struct.ComponentSchema {
  collectionName: 'components_blocks_gallery';
  info: {
    displayName: 'Gallery';
    icon: 'picture';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Media<'images' | 'videos', true> &
      Schema.Attribute.Required;
    layout: Schema.Attribute.Enumeration<['grid', 'carousel']> &
      Schema.Attribute.DefaultTo<'grid'>;
  };
}

export interface BlocksHero extends Struct.ComponentSchema {
  collectionName: 'components_blocks_hero';
  info: {
    displayName: 'Hero';
    icon: 'landscape';
  };
  attributes: {
    ctaLabel: Schema.Attribute.String;
    ctaUrl: Schema.Attribute.String;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    media: Schema.Attribute.Media<'images' | 'videos'>;
    mediaPosition: Schema.Attribute.Enumeration<
      ['right', 'left', 'above', 'below']
    > &
      Schema.Attribute.DefaultTo<'right'>;
    text: Schema.Attribute.Text;
  };
}

export interface BlocksLargeHeading extends Struct.ComponentSchema {
  collectionName: 'components_blocks_large_heading';
  info: {
    description: 'Three lines of large text, no media. For a quote: \u201C above, the quote as the heading, the author below.';
    displayName: 'Large heading';
    icon: 'quote';
  };
  attributes: {
    above: Schema.Attribute.String;
    below: Schema.Attribute.String;
    heading: Schema.Attribute.Text & Schema.Attribute.Required;
  };
}

export interface BlocksMediaText extends Struct.ComponentSchema {
  collectionName: 'components_blocks_media_text';
  info: {
    displayName: 'Media + text';
    icon: 'layout';
  };
  attributes: {
    body: Schema.Attribute.RichText;
    heading: Schema.Attribute.String;
    media: Schema.Attribute.Media<'images' | 'videos'> &
      Schema.Attribute.Required;
    mediaPosition: Schema.Attribute.Enumeration<['left', 'right']> &
      Schema.Attribute.DefaultTo<'left'>;
  };
}

export interface BlocksRichDesignLane extends Struct.ComponentSchema {
  collectionName: 'components_blocks_rich_design_lanes';
  info: {
    description: 'A design lane with a title, text and an image or video beside it.';
    displayName: 'Rich design lane';
    icon: 'apps';
  };
  attributes: {
    designs: Schema.Attribute.Relation<'oneToMany', 'api::design.design'>;
    heading: Schema.Attribute.String & Schema.Attribute.Required;
    media: Schema.Attribute.Media<'images' | 'videos'>;
    mediaPosition: Schema.Attribute.Enumeration<['left', 'right']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'left'>;
    text: Schema.Attribute.Text;
    textColor: Schema.Attribute.Enumeration<['white', 'black']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'white'>;
  };
}

export interface BlocksRichText extends Struct.ComponentSchema {
  collectionName: 'components_blocks_rich_text';
  info: {
    description: 'Markdown';
    displayName: 'Rich text';
    icon: 'feather';
  };
  attributes: {
    body: Schema.Attribute.RichText & Schema.Attribute.Required;
  };
}

export interface BlocksSpecs extends Struct.ComponentSchema {
  collectionName: 'components_blocks_specs';
  info: {
    displayName: 'Specs';
    icon: 'bulletList';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'shared.spec', true> &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface BlocksStep extends Struct.ComponentSchema {
  collectionName: 'components_blocks_step';
  info: {
    displayName: 'Step';
    icon: 'arrowRight';
  };
  attributes: {
    body: Schema.Attribute.RichText;
    media: Schema.Attribute.Media<'images' | 'videos'>;
    title: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface BlocksSteps extends Struct.ComponentSchema {
  collectionName: 'components_blocks_steps';
  info: {
    displayName: 'Steps';
    icon: 'oneToMany';
  };
  attributes: {
    heading: Schema.Attribute.String;
    items: Schema.Attribute.Component<'blocks.step', true> &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface BlocksStoreCta extends Struct.ComponentSchema {
  collectionName: 'components_blocks_store_cta';
  info: {
    description: "Store buttons. Leave links empty on a design page to use the design's own store links.";
    displayName: 'Store CTA';
    icon: 'shoppingCart';
  };
  attributes: {
    heading: Schema.Attribute.String;
    links: Schema.Attribute.Component<'shared.store-link', true>;
    text: Schema.Attribute.Text;
  };
}

export interface BlocksVideo extends Struct.ComponentSchema {
  collectionName: 'components_blocks_video';
  info: {
    description: 'Uploaded file or YouTube/Vimeo URL';
    displayName: 'Video';
    icon: 'play';
  };
  attributes: {
    caption: Schema.Attribute.String;
    embedUrl: Schema.Attribute.String;
    file: Schema.Attribute.Media<'videos'>;
    heading: Schema.Attribute.String;
    orientation: Schema.Attribute.Enumeration<['horizontal', 'vertical']> &
      Schema.Attribute.DefaultTo<'horizontal'>;
    poster: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedContact extends Struct.ComponentSchema {
  collectionName: 'components_shared_contact';
  info: {
    displayName: 'Contact';
    icon: 'phone';
  };
  attributes: {
    address: Schema.Attribute.Text;
    companyId: Schema.Attribute.String;
    email: Schema.Attribute.Email;
    phone: Schema.Attribute.String;
    vatId: Schema.Attribute.String;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seo';
  info: {
    description: 'Overrides for search engines and social sharing';
    displayName: 'SEO';
    icon: 'search';
  };
  attributes: {
    metaDescription: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    metaTitle: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 70;
      }>;
    noindex: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    ogImage: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedSocialLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_social_link';
  info: {
    displayName: 'Social link';
    icon: 'earth';
  };
  attributes: {
    platform: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedSpec extends Struct.ComponentSchema {
  collectionName: 'components_shared_spec';
  info: {
    description: 'Key/value, e.g. Material: PLA';
    displayName: 'Spec';
    icon: 'bulletList';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface SharedStoreLink extends Struct.ComponentSchema {
  collectionName: 'components_shared_store_link';
  info: {
    displayName: 'Store link';
    icon: 'shoppingCart';
  };
  attributes: {
    currency: Schema.Attribute.Enumeration<['CZK', 'EUR', 'USD']> &
      Schema.Attribute.DefaultTo<'CZK'>;
    platform: Schema.Attribute.Enumeration<
      [
        'own-store',
        'printables',
        'makerworld',
        'thangs',
        'cults3d',
        'thingiverse',
        'etsy',
        'other',
      ]
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'own-store'>;
    price: Schema.Attribute.Decimal &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'blocks.design-lane': BlocksDesignLane;
      'blocks.feature-grid': BlocksFeatureGrid;
      'blocks.feature-item': BlocksFeatureItem;
      'blocks.gallery': BlocksGallery;
      'blocks.hero': BlocksHero;
      'blocks.large-heading': BlocksLargeHeading;
      'blocks.media-text': BlocksMediaText;
      'blocks.rich-design-lane': BlocksRichDesignLane;
      'blocks.rich-text': BlocksRichText;
      'blocks.specs': BlocksSpecs;
      'blocks.step': BlocksStep;
      'blocks.steps': BlocksSteps;
      'blocks.store-cta': BlocksStoreCta;
      'blocks.video': BlocksVideo;
      'shared.contact': SharedContact;
      'shared.seo': SharedSeo;
      'shared.social-link': SharedSocialLink;
      'shared.spec': SharedSpec;
      'shared.store-link': SharedStoreLink;
    }
  }
}
